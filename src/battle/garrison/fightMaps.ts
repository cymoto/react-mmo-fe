/**
 * The two maps garrison troops fight on (see fightSetups.ts). The ambush map
 * is 20 x 12 and the village map 15 x 8 (sizes in src/config/fights.ts).
 *
 * - The ambush map: open ground with a few forests, rolled with the fight's
 *   dice. The convoy's 7 carts stand in a ring in the middle: on the 8 tiles
 *   around one middle square (CART_RING_CENTRE), all but the gap at the top
 *   (CART_RING_GAP). Forests never block anyone, so only the carts themselves
 *   wall the middle square in, and the gap keeps it open.
 * - The village map: a wall (ramparts) down WALL_COLUMN, the whole height of
 *   the map except the gate in the middle (GATE_ROWS), where the two doors
 *   stand. Like a lake, nobody walks onto the wall, but shots and spells fly over it.
 *
 * Also here: the lists of tiles each side starts on, and helpers that pick
 * tiles from them (nearest to a spot, or spread round a ring).
 */
import type { SeededDice } from '../../core/random'
import {
  AMBUSH_FORESTS,
  AMBUSH_MAP_COLS,
  AMBUSH_MAP_ROWS,
  CART_RING_CENTRE,
  CART_RING_GAP,
  GATE_ROWS,
  RAID_SPAWN_COLUMNS,
  VILLAGE_MAP_COLS,
  VILLAGE_MAP_ROWS,
  WALL_COLUMN,
} from '../../config/fights'
import { distance, everyTile, sameTile, type BattleMap, type Tile } from '../grid'

/** An empty map of this size: plains everywhere. */
function openMap(cols: number, rows: number): BattleMap {
  return { cols, rows, walls: [], lakes: [], forests: [] }
}

// ---------------------------------------------------------------------------
// The ambush
// ---------------------------------------------------------------------------

/** The ambush map: open ground with a few single forests (never in the ring of carts, its gap or its middle). */
export function ambushMap(dice: SeededDice): BattleMap {
  const map = openMap(AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS)
  const spots = innerTiles(map).filter((tile) => !isInCartRingBlock(tile))
  const count = dice.rollBetween(AMBUSH_FORESTS.min, AMBUSH_FORESTS.max)
  return { ...map, forests: shuffled(spots, dice).slice(0, count) }
}

/**
 * The 8 steps from a square to the tiles around it, clockwise from the top-left corner
 * (corners count: the ring is a 3 x 3 block with the middle square inside).
 */
const AROUND_STEPS: readonly Tile[] = [
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
]

/**
 * Where the convoy's carts stand: the 8 tiles around CART_RING_CENTRE, clockwise from the
 * top-left corner, leaving out the gap (CART_RING_GAP, the one straight above). So 7 tiles.
 */
export function cartRingTiles(): Tile[] {
  return AROUND_STEPS.filter((step) => !sameTile(step, CART_RING_GAP)).map((step) => ({
    x: CART_RING_CENTRE.x + step.x,
    y: CART_RING_CENTRE.y + step.y,
  }))
}

/**
 * True for a tile of the ring's 3 x 3 block: a cart's tile, the gap or the middle square.
 * (A tile is in it when it's at most 1 step away across and at most 1 step away down.)
 */
function isInCartRingBlock(tile: Tile): boolean {
  return Math.abs(tile.x - CART_RING_CENTRE.x) <= 1 && Math.abs(tile.y - CART_RING_CENTRE.y) <= 1
}

/**
 * Where the troops (and the playground's heroes) start in an ambush: every tile
 * off the map's edge and outside the ring's block, nearest a cart first (row by row on a tie),
 * so the first troops placed (the guards) stand right beside a cart.
 */
export function ambushStartTiles(map: BattleMap): Tile[] {
  const carts = cartRingTiles()
  const stepsToNearestCart = (tile: Tile) => Math.min(...carts.map((cart) => distance(tile, cart)))
  // sort keeps tiles the same distance away in the order they came in (row by row).
  return innerTiles(map)
    .filter((tile) => !isInCartRingBlock(tile))
    .sort((a, b) => stepsToNearestCart(a) - stepsToNearestCart(b))
}

/** Every tile not on the map's edge, row by row. */
export function innerTiles(map: BattleMap): Tile[] {
  return everyTile(map).filter((tile) => !isOnEdge(map, tile))
}

/**
 * Every tile on the map's edge, once each, going clockwise from the top-left
 * corner: along the top, down the right side, back along the bottom, up the left.
 * Enemies of an ambush spread out along this ring.
 */
export function edgeRing(map: BattleMap): Tile[] {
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
export function tilesNearestTo(tiles: readonly Tile[], centre: Tile): Tile[] {
  // sort keeps tiles the same distance away in the order they came in (row by row).
  return tiles.filter((tile) => distance(tile, centre) > 0).sort((a, b) => distance(a, centre) - distance(b, centre))
}

/**
 * `count` tiles spread evenly round a ring of tiles (like the map's edge), so the
 * enemies come from every side. Where the spreading starts is rolled with the dice.
 */
export function spreadAlong(ring: readonly Tile[], count: number, dice: SeededDice): Tile[] {
  const taken = Math.min(count, ring.length)
  if (taken === 0) return []
  // `gap` is how many places round the ring each tile is from the one before (it can be a fraction).
  const gap = ring.length / taken
  const start = dice.next() * gap
  return Array.from({ length: taken }, (_, index) => ring[Math.floor(start + index * gap) % ring.length])
}

// ---------------------------------------------------------------------------
// The village defense
// ---------------------------------------------------------------------------

/** The village map: open ground with the wall down WALL_COLUMN, open only at the gate. */
export function villageMap(): BattleMap {
  const ramparts: Tile[] = []
  for (let y = 0; y < VILLAGE_MAP_ROWS; y++) if (!GATE_ROWS.includes(y)) ramparts.push({ x: WALL_COLUMN, y })
  return { ...openMap(VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS), ramparts }
}

/** The gate's two tiles, top first: one door stands on each. */
export function gateTiles(): Tile[] {
  return GATE_ROWS.map((y) => ({ x: WALL_COLUMN, y }))
}

/** Every tile inside the wall (left of it), row by row: where the troops start. */
export function insideTiles(map: BattleMap): Tile[] {
  return everyTile(map).filter((tile) => tile.x < WALL_COLUMN)
}

/** The tiles in the last RAID_SPAWN_COLUMNS columns on the right, shuffled with the dice: where the raiders start. */
export function raidSpawnTiles(map: BattleMap, dice: SeededDice): Tile[] {
  return shuffled(
    everyTile(map).filter((tile) => tile.x >= map.cols - RAID_SPAWN_COLUMNS),
    dice,
  )
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** True for a tile in the first or last row or column. */
function isOnEdge(map: BattleMap, tile: Tile): boolean {
  return tile.x === 0 || tile.y === 0 || tile.x === map.cols - 1 || tile.y === map.rows - 1
}

/**
 * A shuffled copy of the list, using the seeded dice (the Fisher-Yates shuffle:
 * go from the back, swapping each item with a random one at or before it).
 */
export function shuffled<T>(items: readonly T[], dice: SeededDice): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index--) {
    const other = dice.rollBetween(0, index)
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}
