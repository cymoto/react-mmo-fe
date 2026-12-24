/**
 * Sailing: where a ship can get to this turn, and which way it faces when it gets there.
 *
 * A ship sails up to SHIP_MOVE tiles, one step at a time up, down, left or
 * right, around rocks and other ships. It ends facing the way of its last
 * step (n). It can't turn in place, and it can't sail straight backwards
 * (SHIP_CAN_REVERSE), so to turn round it sails in a curve.
 *
 * The player aims a ship with the same gold arrow as the main battle grid
 * (nextArrowPath in battle/paths.ts): the arrow follows the mouse, and the ship
 * sails along it and ends facing the way of the arrow's last step (n). So a
 * move is a path: the ship's own tile first, then each tile it sails through.
 *
 * The enemy plans with "courses": every (tile, facing) a ship can end on.
 * The same tile can be reached facing up by one course and facing left by
 * another, so the search keeps track of (tile, facing) pairs, not just tiles.
 * It's a "breadth-first search": it tries every course 1 step long, then
 * every course 2 steps long, and so on, so each pair is found by its shortest course.
 */
import type { Tile } from '../battle/grid'
import { distance, sameTile, tileKey } from '../battle/grid'
import { nextArrowPath, type Reachable } from '../battle/board/paths'
import { SHIP_CAN_REVERSE, SHIP_MOVE } from '../config/naval'
import { directionBetween, FACINGS, oppositeOf, stepToward, type Facing } from './facing'
import { canStillAct, findShip, shipAt, withLog, withShip, type NavalBattle } from './navalBattle'
import { isOpenWater } from './sea'
import type { Ship } from './ships'

/**
 * One place a ship can end its move: the tile, the way it faces there, how many
 * steps it takes, and the path that gets there (starting with the ship's own tile).
 */
export interface Course {
  tile: Tile
  facing: Facing
  steps: number
  path: Tile[]
}

/** True if the ship can still sail this turn: it hasn't sailed, fired or boarded yet. */
export function canSail(battle: NavalBattle, ship: Ship): boolean {
  return canStillAct(battle, ship) && !ship.hasMoved && !ship.hasActed
}

/** Every (tile, facing) the ship can end on this turn. Its own tile isn't one (that's not moving). */
export function courses(battle: NavalBattle, ship: Ship): Course[] {
  if (!canSail(battle, ship)) return []
  const start: Course = { tile: ship.tile, facing: ship.facing, steps: 0, path: [ship.tile] }
  const seen = new Set([courseKey(start)])
  const found: Course[] = []
  let frontier = [start]
  while (frontier.length > 0) {
    const next: Course[] = []
    for (const course of frontier) {
      for (const step of nextSteps(battle, ship, course)) {
        if (seen.has(courseKey(step))) continue
        seen.add(courseKey(step))
        next.push(step)
        if (!sameTile(step.tile, ship.tile)) found.push(step)
      }
    }
    frontier = next
  }
  return found
}

/** The courses one step longer than this one: each legal next step (see canExtendPath). */
function nextSteps(battle: NavalBattle, ship: Ship, course: Course): Course[] {
  return FACINGS.map((way) => stepToward(course.tile, way))
    .filter((tile) => canExtendPath(battle, ship, course.path, tile))
    .map((tile) => ({
      tile,
      facing: directionBetween(course.tile, tile),
      steps: course.steps + 1,
      path: [...course.path, tile],
    }))
}

/** True if another ship is on the tile (the moving ship's own starting tile is free once it leaves). */
function blockedByShip(battle: NavalBattle, ship: Ship, tile: Tile): boolean {
  const there = shipAt(battle, tile)
  return there !== undefined && there.id !== ship.id
}

/** A course as text, like "3,4:up", so two courses to the same tile and facing count as one. */
function courseKey(course: Course): string {
  return `${tileKey(course.tile)}:${course.facing}`
}

/** Every tile the ship can sail to this turn (each once, whatever the facing). */
export function reachableTiles(battle: NavalBattle, ship: Ship): Tile[] {
  const tiles = new Map<string, Tile>()
  for (const course of courses(battle, ship)) tiles.set(tileKey(course.tile), course.tile)
  return [...tiles.values()]
}

/**
 * For the gold arrow: every tile the ship can sail to (and its own tile, a
 * path of no steps), each with a shortest legal path there. Empty if it can't sail.
 */
export function shipReachable(battle: NavalBattle, ship: Ship): Reachable {
  if (!canSail(battle, ship)) return new Map()
  const reach: Reachable = new Map([[tileKey(ship.tile), [ship.tile]]])
  // Courses come shortest first, so the first one found for a tile is a shortest path to it.
  for (const course of courses(battle, ship)) {
    if (!reach.has(tileKey(course.tile))) reach.set(tileKey(course.tile), course.path)
  }
  return reach
}

/** The way the ship faces at the end of the path: the way of its last step (its own facing if there are no steps). */
export function facingOfPath(ship: Ship, path: Tile[]): Facing {
  if (path.length < 2) return ship.facing
  return directionBetween(path[path.length - 2], path[path.length - 1])
}

/**
 * True if the ship may sail one more step, onto `next`, at the end of the path:
 * it touches the path's tip, isn't straight back the way the path is going,
 * is open sea with no other ship on it, and keeps the path within SHIP_MOVE steps.
 */
export function canExtendPath(battle: NavalBattle, ship: Ship, path: Tile[], next: Tile): boolean {
  const tip = path[path.length - 1]
  if (!tip || distance(tip, next) !== 1) return false
  // A path has one more tile than steps (its first tile is where the ship starts).
  if (path.length > SHIP_MOVE) return false
  const isReverse = directionBetween(tip, next) === oppositeOf(facingOfPath(ship, path))
  if (isReverse && !SHIP_CAN_REVERSE) return false
  return isOpenWater(battle.sea, next) && !blockedByShip(battle, ship, next)
}

/** The gold arrow as the mouse moves to `target`: like the main battle grid's, but only growing by legal sailing steps. */
export function nextShipArrow(battle: NavalBattle, ship: Ship, current: Tile[], target: Tile): Tile[] {
  const canStep = (path: Tile[], next: Tile) => canExtendPath(battle, ship, path, next)
  return nextArrowPath(current, target, shipReachable(battle, ship), SHIP_MOVE, canStep)
}

/**
 * True if the ship can sail this path now: it can still sail, the path starts on
 * its tile, has 1 to SHIP_MOVE steps, every step is legal, and it doesn't end
 * back where it started (sailing round in a square isn't a move).
 */
export function isLegalPath(battle: NavalBattle, ship: Ship, path: Tile[]): boolean {
  if (!canSail(battle, ship) || path.length < 2 || !sameTile(path[0], ship.tile)) return false
  if (sameTile(path[path.length - 1], ship.tile)) return false
  return path.slice(1).every((next, index) => canExtendPath(battle, ship, path.slice(0, index + 1), next))
}

/** Sails the ship along the path, ending facing the way of its last step. Hands back the same battle if it can't. */
export function moveShip(battle: NavalBattle, shipId: string, path: Tile[]): NavalBattle {
  const ship = findShip(battle, shipId)
  if (!ship || !isLegalPath(battle, ship, path)) return battle
  const tile = path[path.length - 1]
  const facing = facingOfPath(ship, path)
  const moved = withShip(battle, { ...ship, tile, facing, hasMoved: true })
  return withLog(moved, `${ship.name} sails to ${tile.x + 1},${tile.y + 1}, facing ${facing}.`)
}
