/**
 * The battle grid: tiles, walls, and the maps battles are fought on.
 *
 * A tile is just { x, y }. x counts columns from the left (0 is the first),
 * y counts rows from the top. Units move one tile at a time, up, down, left
 * or right, never diagonally, like in Fire Emblem.
 */

export interface Tile {
  x: number
  y: number
}

export interface BattleMap {
  cols: number
  rows: number
  /** Tiles nobody can stand on or walk through. */
  walls: Tile[]
}

/**
 * The maps a battle can use. A battle picks one with the quest's dice.
 * Each is 8 by 6 like the demo. The two columns on each side stay clear,
 * because the party starts on the left and the enemies on the right.
 */
export const BATTLE_MAPS: BattleMap[] = [
  // The demo's layout: a wall near the top and an L near the bottom.
  { cols: 8, rows: 6, walls: [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 5, y: 3 }, { x: 5, y: 4 }, { x: 4, y: 4 }] },
  // Two pillars in the middle.
  { cols: 8, rows: 6, walls: [{ x: 3, y: 1 }, { x: 4, y: 1 }, { x: 3, y: 4 }, { x: 4, y: 4 }] },
  // A broken wall down the middle with two gaps.
  { cols: 8, rows: 6, walls: [{ x: 4, y: 0 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 5 }] },
]

/** A short text name for a tile, like "2,5". Handy as a key in a Map or a Set. */
export function tileKey(tile: Tile): string {
  return `${tile.x},${tile.y}`
}

export function sameTile(a: Tile, b: Tile): boolean {
  return a.x === b.x && a.y === b.y
}

/** Steps from one tile to another if nothing were in the way ("Manhattan distance"). */
export function distance(a: Tile, b: Tile): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}

export function isInside(map: BattleMap, tile: Tile): boolean {
  return tile.x >= 0 && tile.y >= 0 && tile.x < map.cols && tile.y < map.rows
}

export function isWall(map: BattleMap, tile: Tile): boolean {
  return map.walls.some((wall) => sameTile(wall, tile))
}

/** The tiles right, down, left and up from this one (in that order), skipping any off the map. */
export function neighbors(map: BattleMap, tile: Tile): Tile[] {
  const steps = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: -1 },
  ]
  return steps.map((step) => ({ x: tile.x + step.x, y: tile.y + step.y })).filter((next) => isInside(map, next))
}
