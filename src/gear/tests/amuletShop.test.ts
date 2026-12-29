/**
 * Buying, putting on, re-picking and taking off amulets (gear/amuletShop.ts),
 * and how an amulet's points count for gear needs, battle stats and HP.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { toMoney, type MoneyLike } from '../../economy/money'
import type { Adventurer } from '../../heroes/adventurers'
import { firstAdventurer, gameWithAdventurer, testAction } from '../../heroes/tests/testGame'
import { returnAllGear } from '../armory'
import { amuletCounts } from '../amuletShop'
import { amuletPrice, type AmuletTier, type WornAmulet } from '../amulets'
import { effectiveStats, heroMaxHp, meetsNeeds } from '../gear'
import { maxHp } from '../../heroes/stats'

const buy = (tier: string) => ({ type: 'buyAmulet', tier, player: LOCAL_PLAYER }) as never
const equip = (tier: string, points: object) => testAction('equipAmulet', { tier, points })
const repick = (points: object) => testAction('setAmuletPoints', { points })
const takeOff = () => testAction('unequipAmulet')

/** A game with adventurer a1 (all stats 1) wearing `amulet`, some money and these amulets in the amulet stash. */
const gameWith = (amuletStash: AmuletTier[] = [], copper: MoneyLike = 0, amulet: WornAmulet | null = null, hero: Partial<Adventurer> = {}): GameState => {
  return gameWithAdventurer({ ...hero, gear: { weapon: null, armor: null, ...hero.gear, amulet } }, { copper: toMoney(copper), amuletStash })
}

describe('buyAmulet', () => {
  it('pays in the amulet’s own tier and puts it in the amulet stash', () => {
    const price = amuletPrice('bronze')
    const after = applyAction(gameWith([], price + 5n), buy('bronze'))
    expect(after.copper).toBe(5n)
    expect(after.amuletStash).toEqual(['bronze'])
  })

  it('does nothing when the player can’t pay or the tier is made up', () => {
    const poor = gameWith([], amuletPrice('gold') - 1n)
    expect(applyAction(poor, buy('gold'))).toEqual(poor)
    const rich = gameWith([], amuletPrice('gold'))
    expect(applyAction(rich, buy('plastic'))).toEqual(rich)
  })
})

describe('equipAmulet', () => {
  it('moves the amulet from the stash onto the hero with the chosen points', () => {
    const after = applyAction(gameWith(['silver']), equip('silver', { strength: 2, faith: 1 }))
    expect(firstAdventurer(after).gear.amulet).toEqual({ tier: 'silver', points: { strength: 2, faith: 1 } })
    expect(after.amuletStash).toEqual([])
  })

  it('keeps only the stats that got points', () => {
    const after = applyAction(gameWith(['bronze']), equip('bronze', { strength: 2, faith: 0 }))
    expect(firstAdventurer(after).gear.amulet?.points).toEqual({ strength: 2 })
  })

  it('puts the amulet they wore back in the stash', () => {
    const worn: WornAmulet = { tier: 'copper', points: { agility: 1 } }
    const after = applyAction(gameWith(['gold'], 0, worn), equip('gold', { agility: 4 }))
    expect(firstAdventurer(after).gear.amulet?.tier).toBe('gold')
    expect(after.amuletStash).toEqual(['copper'])
  })

  it('does nothing without that tier in the stash, with points that don’t add up, or for nobody', () => {
    const game = gameWith(['bronze'])
    expect(applyAction(game, equip('silver', { strength: 3 }))).toEqual(game)
    expect(applyAction(game, equip('bronze', { strength: 3 }))).toEqual(game)
    expect(applyAction(game, testAction('equipAmulet', { adventurer: 'a99', tier: 'bronze', points: { strength: 2 } }))).toEqual(game)
  })
})

describe('setAmuletPoints (re-picking)', () => {
  it('changes where the worn amulet’s points go, for free', () => {
    const game = gameWith([], 100, { tier: 'bronze', points: { strength: 2 } })
    const after = applyAction(game, repick({ wisdom: 1, faith: 1 }))
    expect(firstAdventurer(after).gear.amulet).toEqual({ tier: 'bronze', points: { wisdom: 1, faith: 1 } })
    expect(after.copper).toBe(100n)
  })

  it('does nothing with no amulet on, or with points that don’t add up', () => {
    const bare = gameWith()
    expect(applyAction(bare, repick({ strength: 1 }))).toEqual(bare)
    const wearing = gameWith([], 0, { tier: 'bronze', points: { strength: 2 } })
    expect(applyAction(wearing, repick({ strength: 3 }))).toEqual(wearing)
  })
})

describe('unequipAmulet', () => {
  it('puts the amulet back in the stash and empties the slot', () => {
    const after = applyAction(gameWith([], 0, { tier: 'opal', points: { faith: 12 } }), takeOff())
    expect(firstAdventurer(after).gear.amulet).toBeNull()
    expect(after.amuletStash).toEqual(['opal'])
  })

  it('does nothing when no amulet is on', () => {
    const game = gameWith()
    expect(applyAction(game, takeOff())).toEqual(game)
  })
})

describe('amulet points and other gear', () => {
  // The short sword needs Strength 3; this hero has Strength 1 and a bronze amulet putting 2 into Strength.
  const strongAmulet: WornAmulet = { tier: 'bronze', points: { strength: 2 } }

  it('count toward what gear needs', () => {
    const game = gameWith([], 0, strongAmulet)
    expect(meetsNeeds(firstAdventurer(game), 'short-sword')).toBe(true)
    expect(meetsNeeds(firstAdventurer(gameWith()), 'short-sword')).toBe(false)
  })

  it('taking the amulet off also takes off gear the hero no longer meets the needs of', () => {
    const game = gameWith([], 0, strongAmulet, { gear: { weapon: 'short-sword', armor: null } })
    const after = applyAction(game, takeOff())
    expect(firstAdventurer(after).gear.weapon).toBeNull()
    expect(after.stash).toEqual(['short-sword'])
  })

  it('moving the points away from Strength does the same', () => {
    const game = gameWith([], 0, strongAmulet, { gear: { weapon: 'short-sword', armor: null } })
    const after = applyAction(game, repick({ faith: 2 }))
    expect(firstAdventurer(after).gear.weapon).toBeNull()
  })

  it('a dismissed hero’s amulet goes back to the stash with the rest of their gear', () => {
    const game = gameWith([], 0, strongAmulet, { gear: { weapon: 'short-sword', armor: null } })
    const after = returnAllGear(game, firstAdventurer(game))
    expect(after.amuletStash).toEqual(['bronze'])
    expect(firstAdventurer(after).gear.amulet).toBeNull()
  })
})

describe('amulet points in battle stats and HP', () => {
  const tough: WornAmulet = { tier: 'silver', points: { toughness: 3 } }

  it('raise the stats a hero fights with', () => {
    const hero = firstAdventurer(gameWith([], 0, tough))
    expect(effectiveStats(hero).toughness).toBe(4)
  })

  it('raise the hero’s HP when they go into Toughness or Strength', () => {
    const hero = firstAdventurer(gameWith([], 0, tough))
    expect(heroMaxHp(hero)).toBe(maxHp({ ...hero.stats, toughness: 4 }, hero.level))
  })
})

describe('amuletCounts', () => {
  it('counts the amulets of a tier owned in all, and how many are worn', () => {
    const game = gameWith(['gold', 'gold', 'silver'], 0, { tier: 'gold', points: { strength: 4 } })
    expect(amuletCounts(game, 'gold')).toEqual({ owned: 3, equipped: 1 })
    expect(amuletCounts(game, 'ruby')).toEqual({ owned: 0, equipped: 0 })
  })
})
