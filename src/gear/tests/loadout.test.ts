import { describe, expect, it } from 'vitest'
import { createNewGame, type GameState } from '../../core/gameState'
import type { GearId } from '../gear'
import { gearCounts, loadoutItems } from '../loadout'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

const strong = makeTestAdventurer({ id: 'a1', name: 'Bo', stats: { ...makeTestAdventurer().stats, strength: 5 } })
const weak = makeTestAdventurer({ id: 'a2', name: 'Pip' })

/** A game with the given roster and stash. */
function gameWith(adventurers = [strong, weak], stash: GearId[] = []): GameState {
  return { ...createNewGame(0), adventurers, stash }
}

describe('gearCounts', () => {
  it('counts copies in the stash and copies being worn', () => {
    const wearing = { ...strong, gear: { weapon: 'short-sword' as const, armor: null } }
    const game = gameWith([wearing, weak], ['short-sword', 'short-sword', 'dagger'])
    expect(gearCounts(game, 'short-sword')).toEqual({ owned: 3, equipped: 1 })
    expect(gearCounts(game, 'dagger')).toEqual({ owned: 1, equipped: 0 })
  })

  it('is zero for items nobody owns', () => {
    expect(gearCounts(gameWith(), 'musket')).toEqual({ owned: 0, equipped: 0 })
  })
})

describe('loadoutItems', () => {
  it('lists every kind of item owned, once each, in the armory order', () => {
    const wearing = { ...weak, gear: { weapon: null, armor: 'padded-vest' as const } }
    const game = gameWith([strong, wearing], ['short-sword', 'wooden-club', 'short-sword'])
    expect(loadoutItems(game, strong).map((item) => item.id)).toEqual(['wooden-club', 'short-sword', 'padded-vest'])
  })

  it('says which items the adventurer can use', () => {
    const game = gameWith([strong, weak], ['short-sword'])
    expect(loadoutItems(game, strong)[0].canUse).toBe(true)
    expect(loadoutItems(game, weak)[0].canUse).toBe(false)
  })

  it('says how many spares are in the stash and whether this adventurer wears it', () => {
    const wearing = { ...strong, gear: { weapon: 'short-sword' as const, armor: null } }
    const game = gameWith([wearing, weak], ['short-sword'])
    expect(loadoutItems(game, wearing)[0]).toMatchObject({ id: 'short-sword', spare: 1, wornByThem: true })
    expect(loadoutItems(game, weak)[0]).toMatchObject({ spare: 1, wornByThem: false })
  })

  it('names the others wearing it, so you know where the copies are', () => {
    const wearing = { ...strong, gear: { weapon: 'short-sword' as const, armor: null } }
    const game = gameWith([wearing, weak])
    expect(loadoutItems(game, weak)[0]).toMatchObject({ spare: 0, wornByOthers: ['Bo'] })
    expect(loadoutItems(game, wearing)[0].wornByOthers).toEqual([])
  })

  it('says which slot they have it in, the secondary weapon slot too', () => {
    const adventurer = makeTestAdventurer({ stats: { ...makeTestAdventurer().stats, agility: 5, strength: 5 }, gear: { weapon: 'short-sword', armor: null, secondary: 'hand-crossbow' } })
    const state = { ...createNewGame(0), adventurers: [adventurer] }
    const items = loadoutItems(state, adventurer)
    expect(items.find((item) => item.id === 'short-sword')?.wornIn).toBe('weapon')
    expect(items.find((item) => item.id === 'hand-crossbow')?.wornIn).toBe('secondary')
  })
})
