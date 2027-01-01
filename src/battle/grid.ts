/**
 * The battle grid: tiles and terrain.
 *
 * A tile is just { x, y }. x counts columns from the left (0 is the first),
 * y counts rows from the top. Units move one tile at a time, up, down, left
 * or right, never diagonally, like in Fire Emblem.
 *
 * Terrain (each battle gets its own layout, see terrain.ts):
 * - plains: every tile that isn't a mountain or a lake. Anyone can walk there.
 * - mountains ("walls"): nobody can walk onto them, and they block arrows,
 *   musket shots and spells (line of sight).
 * - lakes: nobody can walk onto them either, but shots and spells fly over.
 * - forests: anyone can walk there, and shots fly through, but whoever stands
 *   in the trees is harder to hit (see dodgeChance in combat.ts).
 * - ramparts: a village's wall, only on the map of a village defense (see
 *   garrison/villageMap.ts). Like a lake, nobody can walk onto it but shots and spells fly over.
 * - a ship's deck (boarding battles only, see src/battle/boarding/deckMap.ts): planks
 *   everywhere, with masts that work just like mountains.
 */

export interface Tile {
  x: number
  y: number
}

export interface BattleMap {
  cols: number
  rows: number
  /** Mountains: nobody can walk onto them, and shots and spells can't pass them. */
  walls: Tile[]
  /** Lakes: nobody can walk onto them, but shots and spells fly over them. */
  lakes: Tile[]
  /** Forests: anyone can walk there, and standing in one makes physical hits easier to dodge. */
  forests: Tile[]
  /**
   * A village's wall (a village defense only): nobody can walk onto it, but shots and spells fly over it.
   * Left out on every other map (quest battles and saves from before it existed), meaning none.
   */
  ramparts?: Tile[]
  /**
   * True for a ship's deck in a boarding battle (see src/battle/boarding/deckMap.ts): its open
   * tiles are wooden planks and its walls are masts (nobody walks onto a mast, and shots can't
   * pass it, like a mountain). Only the pictures change. Left out on every other map, meaning false.
   */
  deck?: boolean
}

/** A short text name for a tile, like "2,5". Handy as a key in a Map or a Set. */
export const tileKey = (tile: Tile): string => {
  return `${tile.x},${tile.y}`
}

/** True if the two tiles are the same place. */
export const sameTile = (a: Tile, b: Tile): boolean => {
  return a.x === b.x && a.y === b.y
}

/** Steps from one tile to another if nothing were in the way ("Manhattan distance"). */
export const distance = (a: Tile, b: Tile): number => {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}

/** Every tile on the map, row by row from the top, left to right in each row. */
export const everyTile = (map: BattleMap): Tile[] => {
  const tiles: Tile[] = []
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) tiles.push({ x, y })
  }
  return tiles
}

/**
 * The `size` x `size` square of tiles centred on `center` (an odd size, like 3 for a Fireball),
 * row by row, without the parts that fall off the map.
 */
export const squareAround = (map: BattleMap, center: Tile, size: number): Tile[] => {
  // How far the square reaches from its middle each way: 1 for a 3 x 3 square.
  const reach = Math.floor(size / 2)
  const tiles: Tile[] = []
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) tiles.push({ x: center.x + dx, y: center.y + dy })
  }
  return tiles.filter((tile) => isInside(map, tile))
}

/** True if the tile is on the map (not off an edge). */
export const isInside = (map: BattleMap, tile: Tile): boolean => {
  return tile.x >= 0 && tile.y >= 0 && tile.x < map.cols && tile.y < map.rows
}

/** True for a mountain. */
export const isWall = (map: BattleMap, tile: Tile): boolean => {
  return map.walls.some((wall) => sameTile(wall, tile))
}

/** True for a lake. */
export const isLake = (map: BattleMap, tile: Tile): boolean => {
  return map.lakes.some((lake) => sameTile(lake, tile))
}

/** True for a forest. */
export const isForest = (map: BattleMap, tile: Tile): boolean => {
  return map.forests.some((forest) => sameTile(forest, tile))
}

/** True for a tile of a village's wall. */
export const isRampart = (map: BattleMap, tile: Tile): boolean => {
  return (map.ramparts ?? []).some((rampart) => sameTile(rampart, tile))
}

/** True if nobody can walk onto the tile: a mountain, a lake or a village wall. */
export const isBlocked = (map: BattleMap, tile: Tile): boolean => {
  return isWall(map, tile) || isLake(map, tile) || isRampart(map, tile)
}

/** How many points to check along a line for each step it covers. More means fewer near misses at corners. */
const SIGHT_SAMPLES_PER_STEP = 4

/**
 * True if a shot or spell from one tile can reach another: no mountain on
 * the straight line between their centres. The two end tiles don't count,
 * and lakes never block. It checks points along the line and asks which
 * tile each point falls in.
 */
export const hasLineOfSight = (map: BattleMap, from: Tile, to: Tile): boolean => {
  const samples = Math.max(1, distance(from, to) * SIGHT_SAMPLES_PER_STEP)
  for (let sample = 1; sample < samples; sample++) {
    const tile = tileAlong(from, to, sample / samples)
    if (!sameTile(tile, from) && !sameTile(tile, to) && isWall(map, tile)) return false
  }
  return true
}

/**
 * The tile under a point on the straight line between two tiles' centres. `along` says how
 * far along the line the point is, from 0 (at `from`) to 1 (at `to`); 0.5 is halfway.
 */
const tileAlong = (from: Tile, to: Tile, along: number): Tile => {
  return { x: Math.round(from.x + (to.x - from.x) * along), y: Math.round(from.y + (to.y - from.y) * along) }
}

/** One step right, down, left and up, in that order (the order paths are searched in). */
const NEIGHBOR_STEPS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]

/** The tiles right, down, left and up from this one (in that order), skipping any off the map. */
export const neighbors = (map: BattleMap, tile: Tile): Tile[] => {
  return NEIGHBOR_STEPS.map((step) => ({ x: tile.x + step.x, y: tile.y + step.y })).filter((next) => isInside(map, next))
}
