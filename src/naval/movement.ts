/**
 * Sailing: where a ship can get to this turn, and which way it faces when it gets there.
 *
 * A ship sails up to SHIP_MOVE tiles, one step at a time up, down, left or
 * right, around rocks and other ships. It ends facing the way of its last
 * step (n). It can't turn in place, and it can't sail straight backwards
 * (SHIP_CAN_REVERSE), so to turn round it sails in a curve.
 *
 * Because the facing at the end matters (it decides which side the cannons
 * point), the search keeps track of (tile, facing) pairs, not just tiles: the
 * same tile can be reached facing up by one course and facing left by another.
 * It's a "breadth-first search": it tries every course 1 step long, then
 * every course 2 steps long, and so on, so each pair is found by its shortest course.
 */
import type { Tile } from '../battle/grid'
import { sameTile, tileKey } from '../battle/grid'
import { SHIP_CAN_REVERSE, SHIP_MOVE } from '../config/naval'
import { FACINGS, oppositeOf, stepToward, type Facing } from './facing'
import { canStillAct, findShip, shipAt, withLog, withShip, type NavalBattle } from './navalBattle'
import { isOpenWater } from './sea'
import type { Ship } from './ships'

/** One place a ship can end its move: the tile, the way it faces there, and how many steps it takes. */
export interface Course {
  tile: Tile
  facing: Facing
  steps: number
}

/** True if the ship can still sail this turn: it hasn't sailed, fired or boarded yet. */
export function canSail(battle: NavalBattle, ship: Ship): boolean {
  return canStillAct(battle, ship) && !ship.hasMoved && !ship.hasActed
}

/** Every (tile, facing) the ship can end on this turn. Its own tile isn't one (that's not moving). */
export function courses(battle: NavalBattle, ship: Ship): Course[] {
  if (!canSail(battle, ship)) return []
  const start: Course = { tile: ship.tile, facing: ship.facing, steps: 0 }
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

/** The courses one step longer than this one: every way but straight back, onto open water with no ship. */
function nextSteps(battle: NavalBattle, ship: Ship, course: Course): Course[] {
  if (course.steps >= SHIP_MOVE) return []
  return FACINGS.filter((way) => SHIP_CAN_REVERSE || way !== oppositeOf(course.facing))
    .map((way) => ({ tile: stepToward(course.tile, way), facing: way, steps: course.steps + 1 }))
    .filter((step) => isOpenWater(battle.sea, step.tile) && !blockedByShip(battle, ship, step.tile))
}

/** True if another ship is on the tile (the moving ship's own starting tile is free once it leaves). */
function blockedByShip(battle: NavalBattle, ship: Ship, tile: Tile): boolean {
  const there = shipAt(battle, tile)
  return there !== undefined && there.id !== ship.id
}

function courseKey(course: Course): string {
  return `${tileKey(course.tile)}:${course.facing}`
}

/** Every tile the ship can sail to this turn (each once, whatever the facing). */
export function reachableTiles(battle: NavalBattle, ship: Ship): Tile[] {
  const tiles = new Map<string, Tile>()
  for (const course of courses(battle, ship)) tiles.set(tileKey(course.tile), course.tile)
  return [...tiles.values()]
}

/** The ways the ship can be facing when it ends on this tile (empty if it can't get there). */
export function facingsAt(battle: NavalBattle, ship: Ship, tile: Tile): Facing[] {
  return courses(battle, ship)
    .filter((course) => sameTile(course.tile, tile))
    .map((course) => course.facing)
}

/** Sails the ship to the tile, ending with that facing. Hands back the same battle if it can't. */
export function moveShip(battle: NavalBattle, shipId: string, tile: Tile, facing: Facing): NavalBattle {
  const ship = findShip(battle, shipId)
  if (!ship || !facingsAt(battle, ship, tile).includes(facing)) return battle
  const moved = withShip(battle, { ...ship, tile, facing, hasMoved: true })
  return withLog(moved, `${ship.name} sails to ${tile.x + 1},${tile.y + 1}, facing ${facing}.`)
}
