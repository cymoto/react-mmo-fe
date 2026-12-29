/**
 * Small tile helpers for the garrison fights' maps (see ambushMap.ts and
 * villageMap.ts): an empty map, the tiles off or on its edge, the tiles
 * nearest a spot, tiles spread round a ring, and a shuffle with the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { distance, everyTile, type BattleMap, type Tile } from '../grid'

/** An empty map of this size: plains everywhere. */
export const openMap = (cols: number, rows: number): BattleMap => {
  return { cols, rows, walls: [], lakes: [], forests: [] }
}

/** Every tile not on the map's edge, row by row. */
export const innerTiles = (map: BattleMap): Tile[] => {
  return everyTile(map).filter((tile) => !isOnEdge(map, tile))
}

/**
 * Every tile on the map's edge, once each, going clockwise from the top-left
 * corner: along the top, down the right side, back along the bottom, up the left.
 * Enemies of an ambush spread out along this ring.
 */
export const edgeRing = (map: BattleMap): Tile[] => {
  const right = map.cols - 1
  const bottom = map.rows - 1
  const ring: Tile[] = []
  for (let x = 0; x <= right; x++) ring.push({ x, y: 0 })
  for (let y = 1; y <= bottom; y++) ring.push({ x: right, y })
  for (let x = right - 1; x >= 0; x--) ring.push({ x, y: bottom })
  for (let y = bottom - 1; y >= 1; y--) ring.push({ x: 0, y })
  return ring
}

/** The tiles in order of steps from `centre`, nearest first (row by row on a tie), without `centre` itself. */
export const tilesNearestTo = (tiles: readonly Tile[], centre: Tile): Tile[] => {
  // sort keeps tiles the same distance away in the order they came in (row by row).
  return tiles.filter((tile) => distance(tile, centre) > 0).sort((a, b) => distance(a, centre) - distance(b, centre))
}

/**
 * `count` tiles spread evenly round a ring of tiles (like the map's edge), so the
 * enemies come from every side. Where the spreading starts is rolled with the dice.
 */
export const spreadAlong = (ring: readonly Tile[], count: number, dice: SeededDice): Tile[] => {
  const taken = Math.min(count, ring.length)
  if (taken === 0) return []
  // `gap` is how many places round the ring each tile is from the one before (it can be a fraction).
  const gap = ring.length / taken
  const start = dice.next() * gap
  return Array.from({ length: taken }, (_, index) => ring[Math.floor(start + index * gap) % ring.length])
}

/** True for a tile in the first or last row or column. */
const isOnEdge = (map: BattleMap, tile: Tile): boolean => {
  return tile.x === 0 || tile.y === 0 || tile.x === map.cols - 1 || tile.y === map.rows - 1
}

/**
 * A shuffled copy of the list, using the seeded dice (the Fisher-Yates shuffle:
 * go from the back, swapping each item with a random one at or before it).
 */
export const shuffled = <T>(items: readonly T[], dice: SeededDice): T[] => {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index--) {
    const other = dice.rollBetween(0, index)
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}
