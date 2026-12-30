import { describe, expect, it } from 'vitest'
import { applyAction } from '../../core/applyAction'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { subtractMoney, toMoney, type MoneyLike } from '../../economy/money'
import { firstAdventurer, gameWithAdventurer, testAction } from '../../heroes/tests/testGame'
import type { Adventurer } from '../../heroes/adventurers'

const levels = UNIQUE_HEROES.noelani.gearLevels

/** A game with Noelani (id a1) at a gear level, and some copper. */
const gameWithNoelani = (copper: MoneyLike, uniqueGearLevel = 1, more: Partial<Adventurer> = {}) => {
  return gameWithAdventurer({ uniqueHeroId: 'noelani', uniqueGearLevel, ...more }, { copper: toMoney(copper) })
}

const upgrade = testAction('upgradeUniqueGear')

describe('upgradeUniqueGear', () => {
  it('pays the next level\u2019s price and raises her gear a level', () => {
    const after = applyAction(gameWithNoelani(levels[1].price), upgrade)
    expect(firstAdventurer(after).uniqueGearLevel).toBe(2)
    expect(after.copper).toBe(0n)
  })

  it('starts from level 1 when no level is saved yet', () => {
    const game = gameWithAdventurer({ uniqueHeroId: 'noelani' }, { copper: toMoney(levels[1].price + 10) })
    const after = applyAction(game, upgrade)
    expect(firstAdventurer(after).uniqueGearLevel).toBe(2)
    expect(after.copper).toBe(subtractMoney(levels[1].price + 10, levels[1].price))
  })

  it('pays each level\u2019s own price', () => {
    const after = applyAction(gameWithNoelani(levels[3].price, 3), upgrade)
    expect(firstAdventurer(after).uniqueGearLevel).toBe(4)
    expect(after.copper).toBe(0n)
  })

  // An upgrade that can't happen changes nothing.
  it.each([
    ['the player cannot pay', gameWithNoelani(levels[1].price - 1)],
    ['her gear is at the top level', gameWithNoelani(10n ** 30n, levels.length)],
    ['the adventurer is not a unique hero', gameWithAdventurer({}, { copper: toMoney(10n ** 30n) })],
  ])('does nothing when %s', (_why, game) => {
    expect(applyAction(game, upgrade)).toEqual(game)
  })

  it('does nothing for an adventurer who is not on the roster', () => {
    const game = gameWithNoelani(10n ** 30n)
    expect(applyAction(game, testAction('upgradeUniqueGear', { adventurer: 'nobody' }))).toEqual(game)
  })
})

describe('her gear can\u2019t be swapped', () => {
  it('refuses to equip armory gear on her', () => {
    const game = { ...gameWithNoelani(0, 1, { stats: { ...gameWithNoelani(0).adventurers[0].stats, strength: 9 } }), stash: ['short-sword' as const] }
    expect(applyAction(game, testAction('equipGear', { item: 'short-sword' }))).toEqual(game)
  })
})
