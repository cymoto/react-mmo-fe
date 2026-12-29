/**
 * A ship in a sea battle, and the little rules about one ship on its own.
 *
 * A ship is of a kind (an Escort, a Skiff..., see shipKinds.ts), which gives it
 * its hull (its hit points: at 0 it sinks), its moves a turn and its cannons.
 * It has a crew (the sailors who sail it and work the cannons) and riflemen (the
 * sharpshooters who fire muskets at close range and lead boarding parties).
 * Each turn it has its kind's moves to sail with, in as many legs as it likes,
 * and in between it can fire each broadside once and its rifles once (shooting
 * back at another ship counts as that one time), in any order (n). Boarding
 * ends its turn.
 *
 * The crew rule (n): a ship needs SAILORS_TO_SAIL sailors to sail at all (one
 * steers), and every cannon it fires in a turn needs one more sailor beyond those,
 * counting both broadsides together. So with 2 crew, 1 steers and 1 fires: one
 * cannon a turn, whichever side. A wall cannon needs no crew.
 */
import type { Tile } from '../battle/grid'
import type { BattleUnit } from '../battle/units'
import { SAILORS_TO_SAIL } from '../config/port'
import type { Facing } from './facing'
import { kindOf, statsOf, type NavalUnitKind } from './shipKinds'
import type { ShownSide } from './shownSide'

/** Which side a ship fights for. A ship taken by boarding switches sides. */
export type NavalSide = 'player' | 'enemy'

/** A ship's two rows of cannons: port is its left side as it faces, starboard its right. */
export type Broadside = 'port' | 'starboard'

export interface Ship {
  id: string
  name: string
  /**
   * What kind of ship it is (or 'wall-cannon' for a gun on the beach wall). Missing (a
   * battle saved before ships had kinds) counts as its side's default kind (see kindOf).
   */
  kind?: NavalUnitKind
  side: NavalSide
  tile: Tile
  /** The way it last sailed. It only changes when the ship moves. */
  facing: Facing
  /**
   * The side its picture shows (left or right): the way of its last left or right step,
   * kept while it sails up or down (see shownSide.ts). It's only the look; the cannons go by
   * facing. Missing (a battle saved before ships were drawn side-on): see shownSideOf.
   */
  shownSide?: ShownSide
  hull: number
  maxHull: number
  /** Sailors: SAILORS_TO_SAIL of them sail the ship, the rest work the cannons. */
  crew: number
  riflemen: number
  /**
   * How many of its moves it has sailed this turn. Missing (a battle
   * saved before ships could sail more than once a turn) counts as none.
   */
  movesUsed?: number
  /** How many cannons it has fired this turn, both sides together (each took a sailor). Missing counts as none. */
  cannonsFired?: number
  /** Its port broadside fired this turn (each side fires once a turn). */
  firedPort: boolean
  /** Its starboard broadside fired this turn. */
  firedStarboard: boolean
  /** Its riflemen fired this turn (on its own volley or shooting back), so they can't again until next turn. */
  riflesFired: boolean
  /** Can't do anything more this turn (it boarded, was just taken by boarding, or the player said it's done). */
  done: boolean
  /**
   * Where it was before it sailed this turn, so the player can take the sail back (Escape, see
   * undoSail.ts). Any other order clears it. Missing or null: there's no sail to take back.
   */
  sailedFrom?: SailStart | null
  /**
   * The player's ship's captain, as the battle unit they fight as if the ship is boarded (a hero
   * from the Shipyard, or the default captain; see src/battle/boarding/deckCrew.ts).
   * Pirate ships always have the Pirate Captain, so theirs is left out. A ship with no hero has
   * the default captain (see defaultCaptainUnit in src/battle/boarding/deckCrew.ts), and so does a
   * ship the player takes in the fight. Null or missing: no captain (a ship in a battle saved
   * before default captains or before captains at all).
   */
  captain?: BattleUnit | null
}

/** Where a ship was, which way it faced and how many moves it had used, before it sailed (see Ship.sailedFrom). */
export interface SailStart {
  tile: Tile
  facing: Facing
  movesUsed: number
  /** The side its picture showed then. Missing (an older save): it keeps the side it shows now. */
  shownSide?: ShownSide
}

/** What a new ship needs; everything else starts fresh (full hull, nothing done). */
export interface NewShip {
  id: string
  name?: string
  /** Missing: the side's default kind. */
  kind?: NavalUnitKind
  side: NavalSide
  tile: Tile
  facing: Facing
  riflemen: number
  crew: number
  /** The player's ship's captain (see Ship.captain). Missing: none. */
  captain?: BattleUnit | null
}

/** A ship at the start of a battle: its kind's full hull, nothing done yet. Any other field can be given too (tests use that). */
export const makeShip = (fields: NewShip & Partial<Ship>): Ship => {
  const kind = kindOf(fields)
  const { hull } = statsOf({ kind, side: fields.side })
  return {
    name: fields.id,
    hull,
    maxHull: hull,
    ...freshTurnFlags(),
    ...fields,
    kind,
  }
}

/** How many cannons the ship has on that side (its kind's cannons, half a side). */
export const cannonsOnSide = (ship: Ship, side: Broadside): number => {
  const stats = statsOf(ship)
  return side === 'port' ? stats.portCannons : stats.starboardCannons
}

/**
 * How many more cannons the ship's crew can fire this turn: one sailor per cannon,
 * beyond the SAILORS_TO_SAIL who sail it, less the cannons already fired.
 * A wall cannon needs no crew, so it's just its cannons not yet fired.
 */
const gunnersFree = (ship: Ship): number => {
  const stats = statsOf(ship)
  const gunners = stats.needsCrew ? ship.crew - SAILORS_TO_SAIL : stats.portCannons + stats.starboardCannons
  return Math.max(0, gunners - (ship.cannonsFired ?? 0))
}

/** True if that side's cannons already fired this turn. */
export const hasFiredSide = (ship: Ship, side: Broadside): boolean => {
  return side === 'port' ? ship.firedPort : ship.firedStarboard
}

/**
 * How many cannons could fire from these sides this turn, all together: the
 * cannons on each side that hasn't fired yet, but no more than the crew can work.
 */
export const cannonsReadyOn = (ship: Ship, sides: Broadside[]): number => {
  const cannons = sides.filter((side) => !hasFiredSide(ship, side)).reduce((sum, side) => sum + cannonsOnSide(ship, side), 0)
  return Math.min(cannons, gunnersFree(ship))
}

/** How many cannons on that side would fire if it fired now (0 if it fired already, or nobody's free to work them). */
export const cannonsReady = (ship: Ship, side: Broadside): number => {
  return cannonsReadyOn(ship, [side])
}

/** How many tiles a turn the ship's kind sails (0 for a wall cannon). */
export const shipMove = (ship: Ship): number => {
  return statsOf(ship).move
}

/** True if it has the sailors to sail at all (SAILORS_TO_SAIL), or needs none. */
const hasSailors = (ship: Ship): boolean => {
  return !statsOf(ship).needsCrew || ship.crew >= SAILORS_TO_SAIL
}

/** How many moves the ship has left to sail this turn (none without the sailors to sail it). */
export const movesLeft = (ship: Ship): number => {
  if (!hasSailors(ship)) return 0
  return Math.max(0, shipMove(ship) - (ship.movesUsed ?? 0))
}

/** The ship with all its moves and shots back, for the start of a turn. */
export const readyForTurn = (ship: Ship): Ship => {
  return { ...ship, ...freshTurnFlags() }
}

/** The turn flags of a ship that hasn't done anything yet this turn. */
const freshTurnFlags = () => {
  return { movesUsed: 0, cannonsFired: 0, firedPort: false, firedStarboard: false, riflesFired: false, done: false }
}
