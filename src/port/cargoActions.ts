/**
 * The player's port actions that move goods between the kingdom and the port
 * (the actions are in core/actions/portActions.ts). Like every rule, each one
 * gives back the very same state when it isn't allowed.
 *
 * - startTradeTrip (needs the Merchant Corps): cargo from the kingdom, ships from port
 *   (each with a sailor and a captain who isn't away on a quest, see captains.ts).
 * - shipStockpileHome: what trips brought back goes from the port to the kingdom.
 */
import { SAILORS_TO_SAIL } from '../config/port'
import type { StartTradeTripAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { addSupplies, emptyResources, isEmpty, SUPPLY_KINDS, takeSupplies, type Resources, type Supplies } from '../map/resources'
import { cargoFrom, cargoValue, isWholePile } from './cargo'
import { captainCanSail } from './captains'
import { raidWaiting } from './raids/navalFights'
import { findPortShip, shipNames, withPortLog, type PortShip } from './port'
import { newTradeTrip } from './tradeTrips'
import { canAfford, earn, pay } from '../economy/wallet'

// --- Trade trips ---

/**
 * Sends a trade trip. Refused without a Merchant Corps, with no cargo, with more of
 * a resource than the kingdom has, with no ships, or with a ship that isn't in port,
 * has fewer than SAILORS_TO_SAIL sailors aboard, or has no captain ready to sail.
 */
export const startTradeTrip = (state: GameState, action: StartTradeTripAction): GameState => {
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
const shipsForTrip = (state: GameState, ids: readonly string[]): PortShip[] | null => {
  if (ids.length === 0 || new Set(ids).size !== ids.length) return null
  const ships = ids.map((id) => findPortShip(state.port, id))
  return ships.every((ship): ship is PortShip => ship !== undefined && ship.crew >= SAILORS_TO_SAIL && captainCanSail(state, ship)) ? ships : null
}

/** True when the cargo is whole, worth something, and the kingdom has that much of every resource. */
const canSendCargo = (state: GameState, cargo: Resources): boolean => {
  if (!isWholePile(cargo) || cargoValue(cargo) === 0) return false
  return canAfford(state, cargo.copper) && SUPPLY_KINDS.every((kind) => cargo[kind] <= state.map.supplies[kind])
}

/** The state with the cargo taken out of the kingdom (copper from the player's copper, the rest from the kingdom's supplies). */
const takeFromKingdom = (state: GameState, cargo: Resources): GameState => {
  const supplies = SUPPLY_KINDS.reduce((left, kind) => ({ ...left, [kind]: left[kind] - cargo[kind] }), state.map.supplies) as Supplies
  return { ...pay(state, cargo.copper), map: { ...state.map, supplies } }
}

// --- The stockpile ---

/**
 * Moves the port's stockpile home: its copper to the player's copper, the rest to the
 * kingdom's supplies. Refused when it's empty, or while pirates raid the port (guess,
 * like a village under attack sends no convoys).
 */
export const shipStockpileHome = (state: GameState): GameState => {
  const port = state.port
  if (isEmpty(port.stockpile) || raidWaiting(port.fights)) return state
  const { taken } = takeSupplies(port.stockpile)
  const map = { ...state.map, supplies: addSupplies(state.map.supplies, taken) }
  const emptied = withPortLog({ ...port, stockpile: emptyResources() }, 'The port’s stockpile went home to the kingdom.')
  return { ...earn(state, port.stockpile.copper), map, port: emptied }
}
