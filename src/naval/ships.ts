/**
 * A ship in a sea battle, and the little rules about one ship on its own.
 *
 * A ship has a hull (its hit points: at 0 it sinks), a crew (the sailors who
 * work the cannons: fewer crew, fewer cannons fire) and riflemen (the
 * sharpshooters who fire muskets at close range and lead boarding parties).
 * Each turn it has SHIP_MOVE moves to sail with, in as many legs as it likes,
 * and in between it can fire each broadside once and its rifles once (shooting
 * back at another ship counts as that one time), in any order (n). Boarding
 * ends its turn.
 */
import type { Tile } from '../battle/grid'
import { CANNONS_PER_SIDE, CREW_PER_CANNON, SHIP_HULL, SHIP_MOVE } from '../config/naval'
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
  /**
   * How many of its SHIP_MOVE moves it has sailed this turn. Missing (a battle
   * saved before ships could sail more than once a turn) counts as none.
   */
  movesUsed?: number
  /** Its port broadside fired this turn (each side fires once a turn). */
  firedPort: boolean
  /** Its starboard broadside fired this turn. */
  firedStarboard: boolean
  /** Its riflemen fired this turn (on its own volley or shooting back), so they can't again until next turn. */
  riflesFired: boolean
  /** Can't do anything more this turn (it boarded, was just taken by boarding, or the player said it's done). */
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

/** How many moves the ship has left to sail this turn. */
export function movesLeft(ship: Ship): number {
  return Math.max(0, SHIP_MOVE - (ship.movesUsed ?? 0))
}

/** The ship with all its moves and shots back, for the start of a turn. */
export function readyForTurn(ship: Ship): Ship {
  return { ...ship, ...freshTurnFlags() }
}

/** The turn flags of a ship that hasn't done anything yet this turn. */
function freshTurnFlags() {
  return { movesUsed: 0, firedPort: false, firedStarboard: false, riflesFired: false, done: false }
}
