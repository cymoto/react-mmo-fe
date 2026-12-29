/**
 * Small bits of wording and limits for ships on the Port panel.
 */
import { SAILORS_TO_SAIL, SHIP_KINDS, type ShipKind } from '../../config/port'
import type { GameState } from '../../core/gameState'
import { findAdventurer } from '../../heroes/adventurers'
import type { Port, PortShip } from '../../port/port'

/**
 * How many of its cannons a ship can fire a turn with this many sailors aboard (n's crew rule:
 * SAILORS_TO_SAIL steer, and every cannon fired takes one more), like "Can fire 2 of 4 cannons a turn".
 */
export const cannonsPerTurnText = (kind: ShipKind, crew: number): string => {
  if (crew < SAILORS_TO_SAIL) return 'Needs a sailor to sail'
  const cannons: number = SHIP_KINDS[kind].cannons
  if (cannons === 0) return 'No cannons'
  return `Can fire ${Math.min(cannons, crew - SAILORS_TO_SAIL)} of ${cannons} cannons a turn`
}

/** The most sailors and riflemen this ship can have aboard: its kind's room, but no more than it has plus those waiting in port. */
export const crewLimits = (ship: PortShip, port: Port): { crew: number; riflemen: number } => {
  const info = SHIP_KINDS[ship.kind]
  return { crew: Math.min(info.maxCrew, ship.crew + port.sailors), riflemen: Math.min(info.maxRiflemen, ship.riflemen + port.riflemen) }
}

/** Who captains the ship, like "Captain Vela", or "default captain" for a ship with no hero (see port/captains.ts). */
export const captainText = (state: GameState, ship: PortShip): string => {
  const hero = ship.captain ? findAdventurer(state.adventurers, ship.captain) : undefined
  return hero ? `Captain ${hero.name}` : 'default captain'
}
