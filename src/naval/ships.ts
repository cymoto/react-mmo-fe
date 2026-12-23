/**
 * A ship in a sea battle, and the little rules about one ship on its own.
 *
 * A ship has a hull (its hit points: at 0 it sinks), a crew (the sailors who
 * work the cannons: fewer crew, fewer cannons fire) and riflemen (the
 * sharpshooters who fire muskets at close range and lead boarding parties).
 * Each turn it can sail once, then fire each broadside once, fire its rifles
 * once (shooting back at another ship counts as that one time) and board.
 */
import type { Tile } from '../battle/grid'
import { CANNONS_PER_SIDE, CREW_PER_CANNON, SHIP_HULL } from '../config/naval'
import type { Facing } from './facing'

/** Which side a ship fights for. A ship taken by boarding switches sides. */
export type NavalSide = 'player' | 'enemy'

/** A ship's two rows of cannons: port is its left side as it faces, starboard its right. */
export type Broadside = 'port' | 'starboard'

export interface Ship {
  id: string
  name: string
  side: NavalSide
  tile: Tile
  /** The way it last sailed. It only changes when the ship moves. */
  facing: Facing
  hull: number
  maxHull: number
  /** Sailors working the cannons. */
  crew: number
  riflemen: number
  /** Sailed this turn already. */
  hasMoved: boolean
  /** Fired or boarded this turn already, so it can't sail any more. */
  hasActed: boolean
  firedPort: boolean
  firedStarboard: boolean
  /** Its riflemen fired this turn (on its own volley or shooting back), so they can't again until next turn. */
  riflesFired: boolean
  /** Can't do anything more this turn (it boarded, or was just taken by boarding). */
  done: boolean
}

/** What a new ship needs; everything else starts fresh (full hull, nothing done). */
export interface NewShip {
  id: string
  name?: string
  side: NavalSide
  tile: Tile
  facing: Facing
  riflemen: number
  crew: number
}

/** A ship at the start of a battle: full hull, nothing done yet. Any other field can be given too (tests use that). */
export function makeShip(fields: NewShip & Partial<Ship>): Ship {
  return {
    name: fields.id,
    hull: SHIP_HULL,
    maxHull: SHIP_HULL,
    ...freshTurnFlags(),
    ...fields,
  }
}

/** How many cannons on one side have enough crew to fire: one per CREW_PER_CANNON sailors, at most CANNONS_PER_SIDE. */
export function workingCannons(ship: Ship): number {
  return Math.min(CANNONS_PER_SIDE, Math.floor(ship.crew / CREW_PER_CANNON))
}

/** The ship with all its moves and shots back, for the start of a turn. */
export function readyForTurn(ship: Ship): Ship {
  return { ...ship, ...freshTurnFlags() }
}

/** The turn flags of a ship that hasn't done anything yet this turn. */
function freshTurnFlags() {
  return { hasMoved: false, hasActed: false, firedPort: false, firedStarboard: false, riflesFired: false, done: false }
}

/** The ship after it fired or boarded: marked as having acted, so it can't sail any more this turn. */
export function afterActing(ship: Ship, changes: Partial<Ship>): Ship {
  return { ...ship, ...changes, hasActed: true }
}
