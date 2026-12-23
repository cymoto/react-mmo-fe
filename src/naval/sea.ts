/**
 * The sea a naval battle is fought on: a grid of open water with a few rocks.
 * Ships can't sail onto rocks. (Cannonballs and musket shots fly over them in
 * this first version.)
 */
import type { Tile } from '../battle/grid'
import { sameTile } from '../battle/grid'
import { SEA_COLS, SEA_ROCKS, SEA_ROWS, SEA_START_COLUMNS } from '../config/naval'
import type { SeededDice } from '../core/random'

export interface Sea {
  cols: number
  rows: number
  rocks: Tile[]
}

/** True if the tile is on the sea and not a rock. */
export function isOpenWater(sea: Sea, tile: Tile): boolean {
  const inside = tile.x >= 0 && tile.y >= 0 && tile.x < sea.cols && tile.y < sea.rows
  return inside && !sea.rocks.some((rock) => sameTile(rock, tile))
}

/** A new sea with a few rocks at random, none in the starting columns on either side. */
export function makeSea(dice: SeededDice): Sea {
  const rocks: Tile[] = []
  const wanted = dice.rollBetween(SEA_ROCKS.min, SEA_ROCKS.max)
  while (rocks.length < wanted) {
    const rock = { x: dice.rollBetween(SEA_START_COLUMNS, SEA_COLS - SEA_START_COLUMNS - 1), y: dice.rollBetween(0, SEA_ROWS - 1) }
    // Rolling the same tile twice just rolls again.
    if (!rocks.some((other) => sameTile(other, rock))) rocks.push(rock)
  }
  return { cols: SEA_COLS, rows: SEA_ROWS, rocks }
}
