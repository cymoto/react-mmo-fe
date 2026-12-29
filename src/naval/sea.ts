/**
 * The sea a naval battle is fought on: a grid of open water with a few rocks.
 * Ships can't sail onto rocks. (Cannonballs and musket shots fly over them in
 * this first version.) At a port raid the far-left column is the port's beach
 * wall: no ship sails onto it, and the wall cannons stand on it.
 */
import type { Tile } from '../battle/grid'
import { sameTile } from '../battle/grid'
import { SEA_COLS, SEA_ROCKS, SEA_ROWS, SEA_START_COLUMNS } from '../config/naval'
import type { SeededDice } from '../core/random'

export interface Sea {
  cols: number
  rows: number
  rocks: Tile[]
  /** True when the far-left column (x = 0) is the beach wall of a port. Missing (an open-sea battle) means no beach. */
  beach?: boolean
}

/** The column the beach wall runs down, when the sea has one: the far left. */
export const BEACH_COLUMN = 0

/** True if the tile is on the sea and not a rock or the beach wall. */
export const isOpenWater = (sea: Sea, tile: Tile): boolean => {
  const inside = tile.x >= 0 && tile.y >= 0 && tile.x < sea.cols && tile.y < sea.rows
  return inside && !isBeach(sea, tile) && !sea.rocks.some((rock) => sameTile(rock, tile))
}

/** True if the tile is on the port's beach wall (only a port raid's sea has one). */
export const isBeach = (sea: Sea, tile: Tile): boolean => {
  return sea.beach === true && tile.x === BEACH_COLUMN
}

/** A new sea with a few rocks at random, none in the starting columns on either side. */
export const makeSea = (dice: SeededDice): Sea => {
  const rocks: Tile[] = []
  const wanted = dice.rollBetween(SEA_ROCKS.min, SEA_ROCKS.max)
  while (rocks.length < wanted) {
    const rock = { x: dice.rollBetween(SEA_START_COLUMNS, SEA_COLS - SEA_START_COLUMNS - 1), y: dice.rollBetween(0, SEA_ROWS - 1) }
    // Rolling the same tile twice just rolls again.
    if (!rocks.some((other) => sameTile(other, rock))) rocks.push(rock)
  }
  return { cols: SEA_COLS, rows: SEA_ROWS, rocks }
}
