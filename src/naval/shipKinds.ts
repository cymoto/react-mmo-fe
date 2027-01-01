/**
 * What kind of thing a unit in a sea battle is, and the numbers that come with it.
 *
 * Most units are ships: a Transport, Escort or Ship of the Line for the player's port,
 * a Skiff, Skirmisher or Raider for the pirates (their numbers are in config/port.ts).
 * The other kind is the wall cannon: a gun on the port's beach wall. It's kept as a
 * Ship too (same hull, same broadside rules, same "knocked out at 0 hull"), so every
 * rule that fires at, lists or removes ships works on it with no special case, but its
 * numbers make it a gun that never moves:
 * - it has no moves, so it never sails,
 * - it stands facing up the wall, so its starboard side looks out to sea (east),
 *   and its one cannon is a starboard gun with no spread: it fires straight out along its row,
 * - it needs no crew to fire, and has no riflemen (so nobody shoots at or boards it).
 */
import { CANNON_RANGE, CANNON_SPREAD, DEFAULT_SHIP_KIND } from '../config/naval'
import { SHIP_KINDS, WALL_CANNON_HP, WALL_CANNON_RANGE, type ShipKind, type ShipKindInfo } from '../config/port'
import type { NavalSide } from './ships'

/** Every kind of unit on the sea: a kind of ship, or a gun on the beach wall. */
export type NavalUnitKind = ShipKind | 'wall-cannon'

/** The numbers a kind of unit fights with. */
export interface UnitStats {
  /** Hull points at the start; at 0 it sinks (or a wall cannon is knocked out). */
  hull: number
  /** Tiles it can sail a turn. */
  move: number
  /** Cannons on its port (left) and starboard (right) sides. */
  portCannons: number
  starboardCannons: number
  /** How far out its cannons reach, and how far ahead or behind they still bear. */
  cannonRange: number
  cannonSpread: number
  /** True if it takes sailors to sail and fire it (every ship); a wall cannon fires by itself. */
  needsCrew: boolean
}

/** What the kind helpers read from a unit (a Ship has both). */
interface HasKind {
  kind?: NavalUnitKind
  side: NavalSide
}

/** A ship's cannons, half on each side: the port side gets the smaller half (rounded down), starboard the rest. */
export const splitCannons = (cannons: number): { port: number; starboard: number } => {
  const port = Math.floor(cannons / 2)
  return { port, starboard: cannons - port }
}

/**
 * A ship kind's numbers from config/port.ts (cannons, hull, move...), typed so the optional
 * ones (fleetPoints, pirateCrew...) can be read on any kind.
 */
export const shipKindInfo = (kind: ShipKind): ShipKindInfo => {
  return SHIP_KINDS[kind]
}

/** The numbers for a kind of unit. */
export const unitStats = (kind: NavalUnitKind): UnitStats => {
  return kind === 'wall-cannon' ? wallCannonStats() : shipStats(kind)
}

/** A ship kind's numbers, from config/port.ts. */
const shipStats = (kind: ShipKind): UnitStats => {
  const info = shipKindInfo(kind)
  const { port, starboard } = splitCannons(info.cannons)
  return { hull: info.hull, move: info.move, portCannons: port, starboardCannons: starboard, cannonRange: CANNON_RANGE, cannonSpread: CANNON_SPREAD, needsCrew: true }
}

/** A wall cannon's numbers: one gun firing straight out along its row, never moving, no crew. */
const wallCannonStats = (): UnitStats => {
  return { hull: WALL_CANNON_HP, move: 0, portCannons: 0, starboardCannons: 1, cannonRange: WALL_CANNON_RANGE, cannonSpread: 0, needsCrew: false }
}

/** The unit's kind. A ship saved before ships had kinds is its side's default kind. */
export const kindOf = (unit: HasKind): NavalUnitKind => {
  return unit.kind ?? DEFAULT_SHIP_KIND[unit.side]
}

/** The numbers for this unit's kind. */
export const statsOf = (unit: HasKind): UnitStats => {
  return unitStats(kindOf(unit))
}

/** True if the unit is a wall cannon on the beach wall, not a ship. */
export const isWallCannon = (unit: HasKind): boolean => {
  return kindOf(unit) === 'wall-cannon'
}
