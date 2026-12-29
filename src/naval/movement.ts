/**
 * Sailing: where a ship can get to this turn, and which way it faces when it gets there.
 *
 * A ship has its kind's moves a turn (a Skiff many, a Ship of the Line few),
 * and none without the sailors to sail it (see movesLeft in ships.ts); a wall
 * cannon never moves. It sails one step at a time up, down, left or right,
 * around rocks, other ships and a port's beach wall, and can stop partway, fire,
 * and sail on with the moves it has left (n). It ends each leg facing the way
 * of its last step (n). It can't turn in place, and it can't sail straight
 * backwards (SHIP_CAN_REVERSE), so to turn round it sails in a curve. A new
 * leg starts from the way it faces, so stopping doesn't let it reverse either.
 *
 * The player steers a ship with a gold arrow that follows the mouse exactly
 * (nextShipArrow): each tile the mouse enters is added to the arrow, so the
 * player can draw a loop and end up, say, straight ahead of the ship but
 * facing up. (The land battles keep their own arrow, nextArrowPath in
 * battle/board/paths.ts, which jumps to the shortest route instead.)
 * A move is a path: the ship's own tile first, then each tile it sails through.
 *
 * The enemy plans with "courses": every (tile, facing) a ship can end on.
 * The same tile can be reached facing up by one course and facing left by
 * another, so the search keeps track of (tile, facing) pairs, not just tiles.
 * It's a "breadth-first search": it tries every course 1 step long, then
 * every course 2 steps long, and so on, so each pair is found by its shortest course.
 */
import type { Tile } from '../battle/grid'
import { distance, sameTile, tileKey } from '../battle/grid'
import type { Reachable } from '../battle/board/paths'
import { SHIP_CAN_REVERSE } from '../config/naval'
import { directionBetween, FACINGS, oppositeOf, stepToward, type Facing } from './facing'
import { canStillAct, findShip, shipAt, withEvent, withLog, withShip, type NavalBattle } from './navalBattle'
import { isOpenWater } from './sea'
import { movesLeft, type Ship } from './ships'
import { shownSideAfter, shownSideOf } from './shownSide'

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

/** True if the ship can still sail this turn: it has moves left and isn't done. Firing doesn't stop it (n). */
export const canSail = (battle: NavalBattle, ship: Ship): boolean => {
  return canStillAct(battle, ship) && movesLeft(ship) > 0
}

/** Every (tile, facing) the ship can end on with the moves it has left. Its own tile isn't one (that's not moving). */
export const courses = (battle: NavalBattle, ship: Ship): Course[] => {
  return coursesOnFrom(battle, ship, [ship.tile])
}

/**
 * Every (tile, facing) the ship could end on by sailing on from the end of
 * `path` (a path that starts on the ship's tile), shortest first. Each course's
 * path is the whole path, `path` included. It never goes back over a tile
 * already on `path`, so an arrow never crosses itself.
 */
const coursesOnFrom = (battle: NavalBattle, ship: Ship, path: Tile[]): Course[] => {
  if (!canSail(battle, ship) || path.length === 0) return []
  const tip = path[path.length - 1]
  const start: Course = { tile: tip, facing: facingOfPath(ship, path), steps: 0, path }
  const onPath = new Set(path.map(tileKey))
  const seen = new Set([courseKey(start)])
  const found: Course[] = []
  let frontier = [start]
  while (frontier.length > 0) {
    const next: Course[] = []
    for (const course of frontier) {
      for (const step of nextSteps(battle, ship, course)) {
        if (seen.has(courseKey(step)) || onPath.has(tileKey(step.tile))) continue
        seen.add(courseKey(step))
        next.push(step)
        found.push(step)
      }
    }
    frontier = next
  }
  return found
}

/** The courses one step longer than this one: each legal next step (see canExtendPath). */
const nextSteps = (battle: NavalBattle, ship: Ship, course: Course): Course[] => {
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
const blockedByShip = (battle: NavalBattle, ship: Ship, tile: Tile): boolean => {
  const there = shipAt(battle, tile)
  return there !== undefined && there.id !== ship.id
}

/** A course as text, like "3,4:up", so two courses to the same tile and facing count as one. */
const courseKey = (course: Course): string => {
  return `${tileKey(course.tile)}:${course.facing}`
}

/** Every tile the ship can sail to this turn (each once, whatever the facing). */
export const reachableTiles = (battle: NavalBattle, ship: Ship): Tile[] => {
  const tiles = new Map<string, Tile>()
  for (const course of courses(battle, ship)) tiles.set(tileKey(course.tile), course.tile)
  return [...tiles.values()]
}

/**
 * Every tile the ship can sail to with its moves left (and its own tile, a
 * path of no steps), each with a shortest legal path there. Empty if it can't sail.
 * The screen uses it when a tile is clicked without the arrow ending there.
 */
export const shipReachable = (battle: NavalBattle, ship: Ship): Reachable => {
  if (!canSail(battle, ship)) return new Map()
  const reach: Reachable = new Map([[tileKey(ship.tile), [ship.tile]]])
  // Courses come shortest first, so the first one found for a tile is a shortest path to it.
  for (const course of courses(battle, ship)) {
    if (!reach.has(tileKey(course.tile))) reach.set(tileKey(course.tile), course.path)
  }
  return reach
}

/** The way the ship faces at the end of the path: the way of its last step (its own facing if there are no steps). */
export const facingOfPath = (ship: Ship, path: Tile[]): Facing => {
  if (path.length < 2) return ship.facing
  return directionBetween(path[path.length - 2], path[path.length - 1])
}

/**
 * True if the ship may sail one more step, onto `next`, at the end of the path:
 * it touches the path's tip, isn't straight back the way the path is going,
 * is open sea with no other ship on it, and keeps the path within the ship's moves left.
 */
export const canExtendPath = (battle: NavalBattle, ship: Ship, path: Tile[], next: Tile): boolean => {
  const tip = path[path.length - 1]
  if (!tip || distance(tip, next) !== 1) return false
  // A path has one more tile than steps (its first tile is where the ship starts).
  if (path.length > movesLeft(ship)) return false
  const isReverse = directionBetween(tip, next) === oppositeOf(facingOfPath(ship, path))
  if (isReverse && !SHIP_CAN_REVERSE) return false
  return isOpenWater(battle.sea, next) && !blockedByShip(battle, ship, next)
}

/**
 * The gold arrow as the mouse moves onto `target`. It follows the mouse exactly:
 * - over a tile already on the arrow: the arrow shrinks back to that tile,
 * - onto a legal next step from the tip: the arrow grows by that tile,
 * - onto a tile further off (the mouse moved fast and skipped some): the gap
 *   is filled with the shortest legal way on from the tip, if the moves left allow,
 * - anything else: the arrow stays as it is (it never jumps back to a straight line from the ship).
 * `current` is the arrow so far, starting on the ship's tile.
 */
export const nextShipArrow = (battle: NavalBattle, ship: Ship, current: Tile[], target: Tile): Tile[] => {
  const onArrowAt = current.findIndex((tile) => sameTile(tile, target))
  if (onArrowAt >= 0) return current.slice(0, onArrowAt + 1)
  // Courses come shortest first, and a legal next step is the shortest of all (1 step).
  const onward = coursesOnFrom(battle, ship, current).find((course) => sameTile(course.tile, target))
  return onward ? onward.path : current
}

/**
 * True if the ship can sail this path now: it can still sail, the path starts on
 * its tile, has 1 step up to its moves left, every step is legal, and it doesn't
 * end back where it started (sailing round in a square isn't a move).
 */
export const isLegalPath = (battle: NavalBattle, ship: Ship, path: Tile[]): boolean => {
  if (!canSail(battle, ship) || path.length < 2 || !sameTile(path[0], ship.tile)) return false
  if (sameTile(path[path.length - 1], ship.tile)) return false
  return path.slice(1).every((next, index) => canExtendPath(battle, ship, path.slice(0, index + 1), next))
}

/**
 * Sails the ship along the path, ending facing the way of its last step, and
 * uses up one move per step. It also adds a sail event, so the screen can glide
 * the ship along the path instead of jumping it to the end. Hands back the same battle if it can't.
 */
export const moveShip = (battle: NavalBattle, shipId: string, path: Tile[]): NavalBattle => {
  const ship = findShip(battle, shipId)
  if (!ship || !isLegalPath(battle, ship, path)) return battle
  const tile = path[path.length - 1]
  const facing = facingOfPath(ship, path)
  const movesUsed = (ship.movesUsed ?? 0) + path.length - 1
  // Its picture turns to the way of its last left or right step (up and down keep the side it showed).
  const startSide = shownSideOf(ship)
  const shownSide = shownSideAfter(startSide, path)
  const moved = withShip(battle, { ...ship, tile, facing, shownSide, movesUsed })
  const sailed = withEvent(moved, { kind: 'sail', shipId, path, startFacing: ship.facing, startSide })
  return withLog(sailed, `${ship.name} sails to ${tile.x + 1},${tile.y + 1}, facing ${facing}.`)
}
