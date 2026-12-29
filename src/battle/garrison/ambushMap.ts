/**
 * The ambush map, where garrison troops guard a convoy (see fightSetups.ts).
 * It's 20 x 12 (sizes in src/config/fights.ts): open ground with a few
 * forests, rolled with the fight's dice. The convoy's 7 carts stand in a ring
 * in the middle: on the 8 tiles around one middle square (CART_RING_CENTRE),
 * all but the gap at the top (CART_RING_GAP). Forests never block anyone, so
 * only the carts themselves wall the middle square in, and the gap keeps it open.
 *
 * Also here: where the troops start (ambushStartTiles). The enemies spread
 * round the map's edge (edgeRing and spreadAlong in mapTiles.ts).
 */
import type { SeededDice } from '../../core/random'
import { AMBUSH_FORESTS, AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, CART_RING_CENTRE, CART_RING_GAP } from '../../config/fights'
import { distance, sameTile, type BattleMap, type Tile } from '../grid'
import { innerTiles, openMap, shuffled } from './mapTiles'

/** The ambush map: open ground with a few single forests (never in the ring of carts, its gap or its middle). */
export const ambushMap = (dice: SeededDice): BattleMap => {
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
export const cartRingTiles = (): Tile[] => {
  return AROUND_STEPS.filter((step) => !sameTile(step, CART_RING_GAP)).map((step) => ({
    x: CART_RING_CENTRE.x + step.x,
    y: CART_RING_CENTRE.y + step.y,
  }))
}

/**
 * True for a tile of the ring's 3 x 3 block: a cart's tile, the gap or the middle square.
 * (A tile is in it when it's at most 1 step away across and at most 1 step away down.)
 */
const isInCartRingBlock = (tile: Tile): boolean => {
  return Math.abs(tile.x - CART_RING_CENTRE.x) <= 1 && Math.abs(tile.y - CART_RING_CENTRE.y) <= 1
}

/**
 * Where the troops (and the playground's heroes) start in an ambush: every tile
 * off the map's edge and outside the ring's block, nearest a cart first (row by row on a tie),
 * so the first troops placed (the guards) stand right beside a cart.
 */
export const ambushStartTiles = (map: BattleMap): Tile[] => {
  const carts = cartRingTiles()
  const stepsToNearestCart = (tile: Tile) => Math.min(...carts.map((cart) => distance(tile, cart)))
  // sort keeps tiles the same distance away in the order they came in (row by row).
  return innerTiles(map)
    .filter((tile) => !isInCartRingBlock(tile))
    .sort((a, b) => stepsToNearestCart(a) - stepsToNearestCart(b))
}
