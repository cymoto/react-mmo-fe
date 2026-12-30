/**
 * Why a button on the Port panel is greyed out, in a few words (shown beside it
 * and when hovering it), or null when the button works. They ask the same
 * questions as the rules in src/port/portActions.ts, which refuse the action
 * anyway; these only let the screen say why before the player clicks.
 */
import { SEA_ROWS } from '../../config/naval'
import { PORT_BUILDINGS, SAILOR_PRICE, SAILORS_TO_SAIL, SEA_RIFLEMAN_PRICE, SHIP_KINDS, WALL_CANNON_PRICE, type PortBuildingKind, type ShipKind, type ShipKindInfo } from '../../config/port'
import type { GameState } from '../../core/gameState'
import { isEmpty, SUPPLY_KINDS, type Resources } from '../../map/resources'
import { cargoValue } from '../../port/cargo'
import { raidWaiting } from '../../port/raids/navalFights'
import { findPortShip, type Port } from '../../port/port'
import { captainCanSail } from '../../port/captains'

const TOO_DEAR = 'Not enough copper'

/** Who the Shipyard hires: a sailor or a rifleman. */
export type CrewRole = 'sailor' | 'rifleman'

/** What hiring `count` sailors or riflemen costs, in copper. */
export const hirePrice = (role: CrewRole, count: number): number => {
  return (role === 'sailor' ? SAILOR_PRICE : SEA_RIFLEMAN_PRICE) * count
}

/** What the Shipyard charges for a ship of this kind (pirate kinds have no price: 0). */
export const shipPrice = (kind: ShipKind): number => {
  const info: ShipKindInfo = SHIP_KINDS[kind]
  return info.price ?? 0
}

/** The Shipyard's or the Merchant Corps' Build button. */
export const buildingBlockedReason = (state: GameState, building: PortBuildingKind): string | null => {
  if (state.port.buildings[building]) return 'Already built'
  return state.copper < PORT_BUILDINGS[building].price ? TOO_DEAR : null
}

/** The Build wall cannon button: one a row of the sea, at most. */
export const wallCannonBlockedReason = (state: GameState): string | null => {
  if (state.port.wallCannons >= SEA_ROWS) return 'The wall is full'
  return state.copper < WALL_CANNON_PRICE ? TOO_DEAR : null
}

/** A ship kind's Order button. */
export const orderBlockedReason = (state: GameState, kind: ShipKind): string | null => {
  if (!state.port.buildings.shipyard) return 'Build the Shipyard first'
  return state.copper < shipPrice(kind) ? TOO_DEAR : null
}

/** The Hire button for `count` sailors or riflemen. */
export const hireBlockedReason = (state: GameState, role: CrewRole, count: number): string | null => {
  if (count < 1) return 'Pick how many'
  return state.copper < hirePrice(role, count) ? TOO_DEAR : null
}

/** The Go trade button, for this cargo on the ships with these ids. */
export const tradeBlockedReason = (state: GameState, cargo: Resources, shipIds: readonly string[]): string | null => {
  if (shipIds.length === 0) return 'Pick a ship to send'
  if (cargoValue(cargo) === 0) return 'Pick some cargo'
  const ships = shipIds.map((id) => findPortShip(state.port, id))
  if (ships.some((ship) => !ship || ship.crew < SAILORS_TO_SAIL)) return 'Each ship needs a sailor aboard'
  if (ships.some((ship) => ship && !captainCanSail(state, ship))) return 'A ship’s captain is away on a quest'
  return kingdomHas(state, cargo) ? null : 'The kingdom hasn’t that much'
}

/** True when the kingdom has at least this much of every resource (copper is the player's copper). */
const kingdomHas = (state: GameState, cargo: Resources): boolean => {
  return cargo.copper <= state.copper && SUPPLY_KINDS.every((kind) => cargo[kind] <= state.map.supplies[kind])
}

/** The Ship to the kingdom button. */
export const stockpileBlockedReason = (port: Port): string | null => {
  if (isEmpty(port.stockpile)) return 'Nothing in the stockpile'
  return raidWaiting(port.fights) ? 'Pirates are raiding the port' : null
}
