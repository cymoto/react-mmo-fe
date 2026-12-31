/**
 * Straight-line moves (n): Noelani's Dash (dash.ts) and Vairess's punch lunge (lunge.ts) share
 * these rules. The unit goes straight up, down, left or right, up to some number of tiles:
 * - through enemies and allies and over lakes, without hurting anyone,
 * - but not through a mountain, an ice wall, a village wall or a cart or door (guess: those count as walls),
 * - and it can only stop on a free tile: on the map, not a lake, with nobody standing there.
 *
 * Pure: no React, no timers.
 */
import { unitAt, type Battle } from '../../battle/battleState'
import { isInside, isLake, isRampart, isWall, type Tile } from '../../battle/grid'
import { isStructure } from '../../battle/board/structures'

/** One step right, down, left and up: the four ways a straight-line move can go. */
export const STRAIGHT_WAYS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
]

/** Every free tile in a straight line from `from`, up to `maxTiles` out each way (nearest first along each way). */
export const straightLineLandings = (battle: Battle, from: Tile, maxTiles: number): Tile[] => {
  return STRAIGHT_WAYS.flatMap((way) => landingsOneWay(battle, from, way, maxTiles))
}

/** The free tiles along one way, up to `maxTiles` out, stopping at the first wall or the map's edge. */
const landingsOneWay = (battle: Battle, from: Tile, way: Tile, maxTiles: number): Tile[] => {
  const landings: Tile[] = []
  for (let step = 1; step <= maxTiles; step++) {
    const tile = { x: from.x + way.x * step, y: from.y + way.y * step }
    if (stopsTheLine(battle, tile)) break
    if (canLandOn(battle, tile)) landings.push(tile)
  }
  return landings
}

/** True if the move can't go on past this tile: off the map, a mountain (or ice), a village wall, or a cart or door. */
const stopsTheLine = (battle: Battle, tile: Tile): boolean => {
  if (!isInside(battle.map, tile) || isWall(battle.map, tile) || isRampart(battle.map, tile)) return true
  const standing = unitAt(battle, tile)
  return standing !== undefined && isStructure(standing)
}

/** True if the unit can stop on this tile: not a lake, and nobody standing there. */
const canLandOn = (battle: Battle, tile: Tile): boolean => {
  return !isLake(battle.map, tile) && unitAt(battle, tile) === undefined
}
