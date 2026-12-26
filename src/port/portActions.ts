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
 * - startTradeTrip (needs the Merchant Corps): cargo from the kingdom, ships from port
 *   (each with a sailor and a captain who isn't away on a quest, see captains.ts).
 * - shipStockpileHome: what trips brought back goes from the port to the kingdom.
 */
import { SEA_ROWS } from '../config/naval'
import {
  PORT_BUILDINGS,
  SAILOR_PRICE,
  SAILORS_TO_SAIL,
  SEA_RIFLEMAN_PRICE,
  SHIP_KINDS,
  WALL_CANNON_PRICE,
  type ShipKindInfo,
} from '../config/port'
import type {
  BuildPortBuildingAction,
  CrewShipAction,
  HirePortCrewAction,
  OrderShipAction,
  StartTradeTripAction,
} from '../core/actions'
import type { GameState } from '../core/gameState'
import { addSupplies, emptyResources, isEmpty, SUPPLY_KINDS, takeSupplies, type Resources, type Supplies } from '../map/resources'
import { cargoFrom, cargoValue, isWholePile } from './cargo'
import { captainCanSail } from './captains'
import { raidWaiting } from './navalFights'
import { findPortShip, hours, replacePortShip, shipNames, withPortLog, type Port, type PortShip } from './port'
import { newTradeTrip } from './tradeTrips'
import { canAfford, earn, pay } from '../economy/wallet'
import type { MoneyLike } from '../economy/money'

/** The state with a changed port. */
function withPort(state: GameState, port: Port): GameState {
  return { ...state, port }
}

/** The state after paying `price` copper, or null when the player can't afford it. */
function paid(state: GameState, price: MoneyLike): GameState | null {
  return canAfford(state, price) ? pay(state, price) : null
}

/** True for a whole number of at least `least` (actions come from screens, so they're checked). */
function isWholeAtLeast(value: number, least: number): boolean {
  return Number.isInteger(value) && value >= least
}

// --- Buildings and wall cannons ---

/** Builds a port building, if it's a real one, not built yet, and the player can afford it. */
export function buildPortBuilding(state: GameState, action: BuildPortBuildingAction): GameState {
  const info = PORT_BUILDINGS[action.building]
  if (!info || state.port.buildings[action.building]) return state
  const after = paid(state, info.price)
  if (!after) return state
  const port = withPortLog({ ...after.port, buildings: { ...after.port.buildings, [action.building]: true } }, `The port built its ${info.name}.`)
  return withPort(after, port)
}

/** Builds one more wall cannon, if the wall has a free row and the player can afford it. */
export function buildWallCannon(state: GameState): GameState {
  if (state.port.wallCannons >= SEA_ROWS) return state
  const after = paid(state, WALL_CANNON_PRICE)
  return after ? withPort(after, { ...after.port, wallCannons: after.port.wallCannons + 1 }) : state
}

// --- The Shipyard ---

/** A kind the player's Shipyard builds (not a pirate kind or an unknown id), or undefined. */
function playerShipKind(kind: string): ShipKindInfo | undefined {
  const info: ShipKindInfo | undefined = SHIP_KINDS[kind as keyof typeof SHIP_KINDS]
  return info?.owner === 'player' ? info : undefined
}

/**
 * Orders a ship: paid now, and the Shipyard starts on it when the ship before it is
 * done (or now, if it's free), finishing it its kind's build hours later.
 */
export function orderShip(state: GameState, action: OrderShipAction): GameState {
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
export function hirePortCrew(state: GameState, action: HirePortCrewAction): GameState {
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
export function crewShip(state: GameState, action: CrewShipAction): GameState {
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
function fitsAboard(ship: PortShip, crew: number, riflemen: number): boolean {
  const info = SHIP_KINDS[ship.kind]
  return isWholeAtLeast(crew, 0) && isWholeAtLeast(riflemen, 0) && crew <= info.maxCrew && riflemen <= info.maxRiflemen
}

// --- Trade trips ---

/**
 * Sends a trade trip. Refused without a Merchant Corps, with no cargo, with more of
 * a resource than the kingdom has, with no ships, or with a ship that isn't in port,
 * has fewer than SAILORS_TO_SAIL sailors aboard, or has no captain ready to sail.
 */
export function startTradeTrip(state: GameState, action: StartTradeTripAction): GameState {
  const cargo = cargoFrom(action.cargo)
  const ships = shipsForTrip(state, action.ships)
  if (!state.port.buildings.merchantCorps || !ships || !canSendCargo(state, cargo)) return state
  const port = state.port
  const trip = newTradeTrip(`t${port.nextTripNumber}`, cargo, ships, action.now)
  const portAfter = withPortLog(
    { ...port, ships: port.ships.filter((ship) => !action.ships.includes(ship.id)), trips: [...port.trips, trip], nextTripNumber: port.nextTripNumber + 1 },
    `A trade trip set sail (${shipNames(ships)}).`,
  )
  return { ...takeFromKingdom(state, cargo), port: portAfter }
}

/** The ships in port with these ids, or null if the list is empty, names a ship twice, or names one that isn't in port or can't sail. */
function shipsForTrip(state: GameState, ids: readonly string[]): PortShip[] | null {
  if (ids.length === 0 || new Set(ids).size !== ids.length) return null
  const ships = ids.map((id) => findPortShip(state.port, id))
  return ships.every((ship): ship is PortShip => ship !== undefined && ship.crew >= SAILORS_TO_SAIL && captainCanSail(state, ship)) ? ships : null
}

/** True when the cargo is whole, worth something, and the kingdom has that much of every resource. */
function canSendCargo(state: GameState, cargo: Resources): boolean {
  if (!isWholePile(cargo) || cargoValue(cargo) === 0) return false
  return canAfford(state, cargo.copper) && SUPPLY_KINDS.every((kind) => cargo[kind] <= state.map.supplies[kind])
}

/** The state with the cargo taken out of the kingdom (copper from the player's copper, the rest from the kingdom's supplies). */
function takeFromKingdom(state: GameState, cargo: Resources): GameState {
  const supplies = SUPPLY_KINDS.reduce((left, kind) => ({ ...left, [kind]: left[kind] - cargo[kind] }), state.map.supplies) as Supplies
  return { ...pay(state, cargo.copper), map: { ...state.map, supplies } }
}

// --- The stockpile ---

/**
 * Moves the port's stockpile home: its copper to the player's copper, the rest to the
 * kingdom's supplies. Refused when it's empty, or while pirates raid the port (guess,
 * like a village under attack sends no convoys).
 */
export function shipStockpileHome(state: GameState): GameState {
  const port = state.port
  if (isEmpty(port.stockpile) || raidWaiting(port.fights)) return state
  const { taken } = takeSupplies(port.stockpile)
  const map = { ...state.map, supplies: addSupplies(state.map.supplies, taken) }
  const emptied = withPortLog({ ...port, stockpile: emptyResources() }, 'The port’s stockpile went home to the kingdom.')
  return { ...earn(state, port.stockpile.copper), map, port: emptied }
}
