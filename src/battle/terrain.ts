/**
 * Terrain: each battle gets its own layout of plains, mountains, lakes and forests,
 * made with the quest's seeded dice (so the same quest always gets the same
 * layout, which later lets every player in a multiplayer game see the same map).
 *
 * How it's made:
 * 1. Start with plains everywhere on an 8 by 6 grid.
 * 2. Drop a few mountain ranges and lakes in the middle columns. Each starts
 *    on one tile and spreads to a few tiles next to it.
 * 3. A tile is only added if someone could still walk from the left side to
 *    the right side, so a battle can never be cut in two.
 * 4. Last, a few forests grow on plains in the middle. They don't block
 *    anyone, so they can go anywhere there.
 * The two columns on each side stay plains, because the party starts on the
 * left and the enemies on the right.
 */
import type { SeededDice } from '../core/random'
import { isBlocked, isForest, isInside, neighbors, tileKey, type BattleMap, type Tile } from './grid'
import { MAP_COLS, MAP_ROWS, SPAWN_COLUMNS, MOUNTAIN_RANGES, LAKES, FORESTS, FEATURE_SIZE } from '../config/terrain'

// These numbers live in the config files (src/config/), so they're easy to change.
export { MAP_COLS, MAP_ROWS, SPAWN_COLUMNS, MOUNTAIN_RANGES, LAKES, FEATURE_SIZE }

/** A new terrain layout for one battle. */
export function generateTerrain(dice: SeededDice): BattleMap {
  const map: BattleMap = { cols: MAP_COLS, rows: MAP_ROWS, walls: [], lakes: [], forests: [] }
  repeat(dice.rollBetween(MOUNTAIN_RANGES.min, MOUNTAIN_RANGES.max), () => growFeature(map, dice, map.walls))
  repeat(dice.rollBetween(LAKES.min, LAKES.max), () => growFeature(map, dice, map.lakes))
  repeat(dice.rollBetween(FORESTS.min, FORESTS.max), () => growFeature(map, dice, map.forests, canPlant))
  return map
}

/** A forest can grow on any plains tile in the middle that isn't already a forest. */
function canPlant(map: BattleMap, tile: Tile): boolean {
  return isMiddle(map, tile) && !isBlocked(map, tile) && !isForest(map, tile)
}

/** Starts a mountain range, lake or forest on a random middle tile and spreads it to a few neighbours that `fits` allows. */
function growFeature(map: BattleMap, dice: SeededDice, into: Tile[], fits: (map: BattleMap, tile: Tile) => boolean = canPlace): void {
  let tile = dice.pickFrom(middleTiles(map))
  repeat(dice.rollBetween(FEATURE_SIZE.min, FEATURE_SIZE.max), () => {
    if (fits(map, tile)) into.push(tile)
    const nextOptions = neighbors(map, tile).filter((next) => isMiddle(map, next))
    if (nextOptions.length > 0) tile = dice.pickFrom(nextOptions)
  })
}

/** A tile can become a mountain or lake if it's plains in the middle and the two sides still connect afterward. */
function canPlace(map: BattleMap, tile: Tile): boolean {
  if (!isMiddle(map, tile) || isBlocked(map, tile)) return false
  const trial: BattleMap = { ...map, walls: [...map.walls, tile] }
  return sidesConnect(trial)
}

/** True if someone could walk from the left column to the right column (a breadth-first search). */
export function sidesConnect(map: BattleMap): boolean {
  const leftColumn: Tile[] = []
  for (let y = 0; y < map.rows; y++) leftColumn.push({ x: 0, y })
  const seen = new Set(leftColumn.map(tileKey))
  const queue = [...leftColumn]
  while (queue.length > 0) {
    const tile = queue.shift()!
    if (tile.x === map.cols - 1) return true
    for (const next of neighbors(map, tile)) {
      if (isBlocked(map, next) || seen.has(tileKey(next))) continue
      seen.add(tileKey(next))
      queue.push(next)
    }
  }
  return false
}

/** True for tiles outside the starting columns on both sides. */
function isMiddle(map: BattleMap, tile: Tile): boolean {
  return isInside(map, tile) && tile.x >= SPAWN_COLUMNS && tile.x < map.cols - SPAWN_COLUMNS
}

/** Every tile outside the starting columns, row by row. */
function middleTiles(map: BattleMap): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < map.rows; y++) {
    for (let x = SPAWN_COLUMNS; x < map.cols - SPAWN_COLUMNS; x++) tiles.push({ x, y })
  }
  return tiles
}

/** Runs `step` this many times. */
function repeat(times: number, step: () => void): void {
  for (let i = 0; i < times; i++) step()
}
