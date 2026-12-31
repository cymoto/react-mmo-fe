/**
 * Helpers for the naval tests only: a ship with sensible numbers, a small
 * open sea with chosen rocks (or a port raid's sea with its beach wall), a
 * battle from a list of ships, and dice that roll what a test wants.
 */
import { SeededDice } from '../../core/random'
import type { Tile } from '../../battle/grid'
import { makeShip, type Ship } from '../ships'
import type { NavalBattle } from '../navalBattle'

/** A ship with every number filled in; pass only what the test cares about. */
export const makeTestShip = (fields: Partial<Ship> & { id: string }): Ship => {
  return makeShip({ side: 'player', tile: { x: 0, y: 0 }, facing: 'right', riflemen: 4, crew: 8, ...fields })
}

/** A battle on an open 16 x 10 sea (plus any rocks given), on the player's first turn. */
export const makeTestBattle = (ships: Ship[], rocks: Tile[] = []): NavalBattle => {
  return { sea: { cols: 16, rows: 10, rocks }, ships, turn: 1, result: null, log: [], events: [], seed: 1 }
}

/** The same battle on a port raid's sea: the beach wall down the far-left column. */
export const makeTestBeachBattle = (ships: Ship[], rocks: Tile[] = []): NavalBattle => {
  const battle = makeTestBattle(ships, rocks)
  return { ...battle, sea: { ...battle.sea, beach: true } }
}

/** Dice whose every roll is `value` (0 = the lowest roll, so every chance succeeds; 0.99 = every chance fails). */
export const fixedDice = (value: number): SeededDice => {
  const dice = new SeededDice(0)
  dice.next = () => value
  return dice
}

/** Dice that roll the given values in order, then keep rolling the last one. */
export const diceRolling = (values: number[]): SeededDice => {
  const dice = new SeededDice(0)
  let index = 0
  dice.next = () => values[Math.min(index++, values.length - 1)]
  return dice
}
