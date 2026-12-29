import { describe, expect, it } from 'vitest'
import { createNewGame, type GameState } from '../../core/gameState'
import type { GearId } from '../gear'
import { gearCounts } from '../loadout'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

const strong = makeTestAdventurer({ id: 'a1', name: 'Bo', stats: { ...makeTestAdventurer().stats, strength: 5 } })
const weak = makeTestAdventurer({ id: 'a2', name: 'Pip' })

/** A game with the given roster and stash. */
const gameWith = (adventurers = [strong, weak], stash: GearId[] = []): GameState => {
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
