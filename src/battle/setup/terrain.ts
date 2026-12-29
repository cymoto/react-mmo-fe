/**
 * Terrain: each battle gets its own layout of plains, mountains, lakes and forests,
 * made with the quest's seeded dice (so the same quest always gets the same
 * layout, which later lets every player in a multiplayer game see the same map).
 *
 * How it's made:
 * 1. Start with plains everywhere on a MAP_COLS by MAP_ROWS grid (see src/config/terrain.ts).
 * 2. Drop a few mountain ranges and lakes in the middle columns. Each starts
 *    on one tile and spreads to a few tiles next to it.
 * 3. A tile is only added if someone could still walk from the left side to
 *    the right side, so a battle can never be cut in two (see wouldCutTheMap).
 * 4. Last, a few forests grow on plains in the middle. They don't block
 *    anyone, so they can go anywhere there.
 * The two columns on each side stay plains, because the party starts on the
 * left and the enemies on the right.
 */
import type { SeededDice } from '../../core/random'
import { everyTile, isBlocked, isForest, isInside, neighbors, tileKey, type BattleMap, type Tile } from '../grid'
import { terrainBlocker } from '../board/paths'
import { MAP_COLS, MAP_ROWS, SPAWN_COLUMNS, MOUNTAIN_RANGES, LAKES, FORESTS, FEATURE_SIZE } from '../../config/terrain'

// These numbers live in the config files (src/config/), so they're easy to change.
export { MAP_COLS, MAP_ROWS, SPAWN_COLUMNS, MOUNTAIN_RANGES, LAKES, FEATURE_SIZE }

/** A new terrain layout for one battle. */
export const generateTerrain = (dice: SeededDice): BattleMap => {
  const map: BattleMap = { cols: MAP_COLS, rows: MAP_ROWS, walls: [], lakes: [], forests: [] }
  repeat(dice.rollBetween(MOUNTAIN_RANGES.min, MOUNTAIN_RANGES.max), () => growFeature(map, dice, map.walls))
  repeat(dice.rollBetween(LAKES.min, LAKES.max), () => growFeature(map, dice, map.lakes))
  repeat(dice.rollBetween(FORESTS.min, FORESTS.max), () => growFeature(map, dice, map.forests, canPlant))
  return map
}

/** A forest can grow on any plains tile in the middle that isn't already a forest. */
const canPlant = (map: BattleMap, tile: Tile): boolean => {
  return isMiddle(map, tile) && !isBlocked(map, tile) && !isForest(map, tile)
}

/** Starts a mountain range, lake or forest on a random middle tile and spreads it to a few neighbours that `fits` allows. */
const growFeature = (map: BattleMap, dice: SeededDice, into: Tile[], fits: (map: BattleMap, tile: Tile) => boolean = canPlace): void => {
  let tile = dice.pickFrom(middleTiles(map))
  repeat(dice.rollBetween(FEATURE_SIZE.min, FEATURE_SIZE.max), () => {
    if (fits(map, tile)) into.push(tile)
    const nextOptions = neighbors(map, tile).filter((next) => isMiddle(map, next))
    if (nextOptions.length > 0) tile = dice.pickFrom(nextOptions)
  })
}

/** A tile can become a mountain or lake if it's plains in the middle and the two sides still connect afterward. */
const canPlace = (map: BattleMap, tile: Tile): boolean => {
  if (!isMiddle(map, tile) || isBlocked(map, tile)) return false
  return !wouldCutTheMap(map, tile)
}

/**
 * True if blocking this tile would cut the map in two.
 *
 * The left side is cut off from the right exactly when blocked tiles make an
 * unbroken line (corners touching is enough) from the top edge to the bottom
 * edge, like a wall across the map. The map is never cut before a tile is
 * added, so if a line appears it must go through the new tile. So we only
 * look at the blocked tiles joined to the new one (all 8 sides, a "flood
 * fill"), and check whether they reach both the top and the bottom row.
 * There are only a few dozen blocked tiles, so this is much quicker than
 * walking across the whole map (sidesConnect) every time.
 */
const wouldCutTheMap = (map: BattleMap, tile: Tile): boolean => {
  const isTerrainBlocked = terrainBlocker(map)
  const seen = new Set([tileKey(tile)])
  const group = [tile] // the new tile and the blocked tiles joined to it
  for (let next = 0; next < group.length; next++) {
    for (const around of tilesAround(group[next])) {
      if (!isTerrainBlocked(around) || seen.has(tileKey(around))) continue
      seen.add(tileKey(around))
      group.push(around)
    }
  }
  return group.some((t) => t.y === 0) && group.some((t) => t.y === map.rows - 1)
}

/** The 8 tiles around this one: the 4 sides and the 4 corners (some may be off the map). */
const tilesAround = (tile: Tile): Tile[] => {
  const around: Tile[] = []
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) if (dx !== 0 || dy !== 0) around.push({ x: tile.x + dx, y: tile.y + dy })
  }
  return around
}

/** True if someone could walk from the left column to the right column (a breadth-first search). */
export const sidesConnect = (map: BattleMap): boolean => {
  const leftColumn: Tile[] = []
  for (let y = 0; y < map.rows; y++) leftColumn.push({ x: 0, y })
  const isTerrainBlocked = terrainBlocker(map) // a quick lookup, made once for this search
  const seen = new Set(leftColumn.map(tileKey))
  const queue = [...leftColumn]
  // Reading the queue with a moving index is much quicker than queue.shift() on a big map.
  for (let next = 0; next < queue.length; next++) {
    const tile = queue[next]
    if (tile.x === map.cols - 1) return true
    for (const next of neighbors(map, tile)) {
      if (isTerrainBlocked(next) || seen.has(tileKey(next))) continue
      seen.add(tileKey(next))
      queue.push(next)
    }
  }
  return false
}

/** True for tiles outside the starting columns on both sides. */
const isMiddle = (map: BattleMap, tile: Tile): boolean => {
  return isInside(map, tile) && tile.x >= SPAWN_COLUMNS && tile.x < map.cols - SPAWN_COLUMNS
}

/** Every tile outside the starting columns, row by row. */
const middleTiles = (map: BattleMap): Tile[] => {
  return everyTile(map).filter((tile) => isMiddle(map, tile))
}

/** Runs `step` this many times. */
const repeat = (times: number, step: () => void): void => {
  for (let i = 0; i < times; i++) step()
}
