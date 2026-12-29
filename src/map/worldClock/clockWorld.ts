/**
 * The "world" the world clock passes from one event to the next (see
 * worldClock.ts): only the parts of the game state the map's events can
 * change. Keeping it small means each event can only touch what it should.
 *
 * Like everything on the map, it's plain data: every function here gives
 * back a changed copy instead of changing the world it was given.
 */
import type { GameState } from '../../core/gameState'
import type { SeededDice } from '../../core/random'
import { fightSeed, type Fight } from '../raids/fights'
import type { WorldMap } from '../worldMap'
import type { Money } from '../../economy/money'

/** The things the clock changes: the map, the player's copper, and the fights waiting for the player. */
export interface World {
  map: WorldMap
  /** The player's money, counted in copper (a BigInt, see economy/money.ts). */
  copper: Money
  fights: Fight[]
  nextFightNumber: number
}

/** The world part of a game state, for the clock to work on. */
export const worldOf = (state: GameState): World => {
  return { map: state.map, copper: state.copper, fights: state.fights, nextFightNumber: state.nextFightNumber }
}

/** The same world with a changed map. */
export const withMap = (world: World, map: WorldMap): World => {
  return { ...world, map }
}

/** What a new fight is about; withNewFight fills in its id, seed and time. */
export type FightStart = Pick<Fight, 'kind' | 'village' | 'convoy' | 'strength' | 'troops'>

/**
 * The world with a new fight waiting for the player, numbered "f1", "f2"...
 * Its seed is mixed from the dice's seed (see fightSeed), so no dice are rolled.
 */
export const withNewFight = (world: World, start: FightStart, time: number, dice: SeededDice): World => {
  const number = world.nextFightNumber
  const fight: Fight = { ...start, id: `f${number}`, seed: fightSeed(dice.seed, number), startedAt: time, battle: null }
  return { ...world, fights: [...world.fights, fight], nextFightNumber: number + 1 }
}
