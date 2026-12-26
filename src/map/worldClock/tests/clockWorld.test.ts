// Tests for the small "world" the world clock passes along (clockWorld.ts).
import { describe, expect, it } from 'vitest'
import { noTroops } from '../../../config/troops'
import { createNewGame } from '../../../core/gameState'
import { SeededDice } from '../../../core/random'
import { withMap, withNewFight, worldOf, type FightStart } from '../clockWorld'
import { fightSeed } from '../../raids/fights'

/** What a defense fight for village v1 is about. */
const defenseOfV1: FightStart = { kind: 'defense', village: 'v1', convoy: null, strength: 3, troops: { ...noTroops(), guard: 2 } }

describe('worldOf', () => {
  it('takes the map, copper, fights and fight number from the game', () => {
    const game = { ...createNewGame(0, 1), copper: 77n, nextFightNumber: 4 }
    expect(worldOf(game)).toEqual({ map: game.map, copper: 77n, fights: game.fights, nextFightNumber: 4 })
  })
})

describe('withMap', () => {
  it('swaps only the map', () => {
    const world = worldOf(createNewGame(0, 1))
    const map = { ...world.map, clock: 99 }
    expect(withMap(world, map)).toEqual({ ...world, map })
  })
})

describe('withNewFight', () => {
  it('adds a numbered fight with a seed mixed from the dice, without rolling them', () => {
    const world = { ...worldOf(createNewGame(0, 1)), nextFightNumber: 3 }
    const dice = new SeededDice(42)
    const after = withNewFight(world, defenseOfV1, 5000, dice)
    expect(dice.seed).toBe(42)
    expect(after.nextFightNumber).toBe(4)
    expect(after.fights).toEqual([{ ...defenseOfV1, id: 'f3', seed: fightSeed(42, 3), startedAt: 5000, battle: null }])
  })
})
