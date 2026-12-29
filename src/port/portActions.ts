/**
 * What the player does at the port (the actions are in core/actions/portActions.ts).
 * Every rule checks the action first and gives back the very same state when it
 * isn't allowed (can't afford it, no such ship, too many men...).
 *
 * - buildPortBuilding: the Shipyard or the Merchant Corps, one of each.
 * - buildWallCannon: one more cannon on the beach wall, up to one a row of the naval map (n).
 * - orderShip (needs the Shipyard): paid now, built one at a time, done after its build hours.
 * - hirePortCrew (needs the Shipyard): sailors or riflemen, paid per head, waiting in port.
 * - crewShip: how many sailors and riflemen are aboard a ship in port (up to its kind's room).
 *
 * Sending cargo out on a trade trip and bringing the stockpile home are in cargoActions.ts.
 */
import { SEA_ROWS } from '../config/naval'
import { PORT_BUILDINGS, SAILOR_PRICE, SEA_RIFLEMAN_PRICE, SHIP_KINDS, WALL_CANNON_PRICE, type ShipKindInfo } from '../config/port'
import type { BuildPortBuildingAction, CrewShipAction, HirePortCrewAction, OrderShipAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { findPortShip, hours, replacePortShip, withPort, withPortLog, type PortShip } from './port'
import { canAfford, pay } from '../economy/wallet'
import type { MoneyLike } from '../economy/money'

/** The state after paying `price` copper, or null when the player can't afford it. */
const paid = (state: GameState, price: MoneyLike): GameState | null => {
  return canAfford(state, price) ? pay(state, price) : null
}

/** True for a whole number of at least `least` (actions come from screens, so they're checked). */
const isWholeAtLeast = (value: number, least: number): boolean => {
  return Number.isInteger(value) && value >= least
}

// --- Buildings and wall cannons ---

/** Builds a port building, if it's a real one, not built yet, and the player can afford it. */
export const buildPortBuilding = (state: GameState, action: BuildPortBuildingAction): GameState => {
  const info = PORT_BUILDINGS[action.building]
  if (!info || state.port.buildings[action.building]) return state
  const after = paid(state, info.price)
  if (!after) return state
  const port = withPortLog({ ...after.port, buildings: { ...after.port.buildings, [action.building]: true } }, `The port built its ${info.name}.`)
  return withPort(after, port)
}

/** Builds one more wall cannon, if the wall has a free row and the player can afford it. */
export const buildWallCannon = (state: GameState): GameState => {
  if (state.port.wallCannons >= SEA_ROWS) return state
  const after = paid(state, WALL_CANNON_PRICE)
  return after ? withPort(after, { ...after.port, wallCannons: after.port.wallCannons + 1 }) : state
}

// --- The Shipyard ---

/** A kind the player's Shipyard builds (not a pirate kind or an unknown id), or undefined. */
const playerShipKind = (kind: string): ShipKindInfo | undefined => {
  const info: ShipKindInfo | undefined = SHIP_KINDS[kind as keyof typeof SHIP_KINDS]
  return info?.owner === 'player' ? info : undefined
}

/**
 * Orders a ship: paid now, and the Shipyard starts on it when the ship before it is
 * done (or now, if it's free), finishing it its kind's build hours later.
 */
export const orderShip = (state: GameState, action: OrderShipAction): GameState => {
  const info = playerShipKind(action.kind)
  if (!state.port.buildings.shipyard || !info) return state
  const after = paid(state, info.price ?? 0)
  if (!after) return state
  const last = after.port.shipOrders[after.port.shipOrders.length - 1]
  const startsAt = Math.max(action.now, last?.doneAt ?? action.now)
  const order = { kind: action.kind, startsAt, doneAt: startsAt + hours(info.buildHours ?? 0) }
  return withPort(after, { ...after.port, shipOrders: [...after.port.shipOrders, order] })
}

/** Hires sailors or riflemen at the Shipyard, paid per head. */
export const hirePortCrew = (state: GameState, action: HirePortCrewAction): GameState => {
  if (!state.port.buildings.shipyard || !isWholeAtLeast(action.count, 1)) return state
  const pricePerHead = action.role === 'sailor' ? SAILOR_PRICE : SEA_RIFLEMAN_PRICE
  const after = paid(state, pricePerHead * action.count)
  if (!after) return state
  const port = after.port
  const hired = action.role === 'sailor' ? { ...port, sailors: port.sailors + action.count } : { ...port, riflemen: port.riflemen + action.count }
  return withPort(after, hired)
}

// --- Crews ---

/**
 * Sets who's aboard a ship in port. Refused if there's no such ship, the numbers
 * don't fit its kind's room, or there aren't enough men waiting in port for the extra.
 */
export const crewShip = (state: GameState, action: CrewShipAction): GameState => {
  const port = state.port
  const ship = findPortShip(port, action.ship)
  if (!ship || !fitsAboard(ship, action.crew, action.riflemen)) return state
  const sailors = port.sailors + ship.crew - action.crew
  const riflemen = port.riflemen + ship.riflemen - action.riflemen
  if (sailors < 0 || riflemen < 0) return state
  const crewed = replacePortShip(port, { ...ship, crew: action.crew, riflemen: action.riflemen })
  return withPort(state, { ...crewed, sailors, riflemen })
}

/** True when these numbers are whole, 0 or more, and fit the ship's kind (maxCrew, maxRiflemen). */
const fitsAboard = (ship: PortShip, crew: number, riflemen: number): boolean => {
  const info = SHIP_KINDS[ship.kind]
  return isWholeAtLeast(crew, 0) && isWholeAtLeast(riflemen, 0) && crew <= info.maxCrew && riflemen <= info.maxRiflemen
}
