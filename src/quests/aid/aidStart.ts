/**
 * Starting an aid quest (see questStart.ts for the rest of starting a quest).
 *
 * It can only start with enough food and medicine in the kingdom (n). A sea route (naval,
 * or both) also needs the port town open and a crewed transport in port: every ship in port
 * with a sailor aboard sails with the cargo (the transports carry it, the others guard it;
 * guess), and they're gone from the port until the quest ends.
 *
 * When it starts, the cargo leaves the kingdom's stock (n). The party then takes the rest of
 * the kingdom's supplies as on any quest, and brings back what it doesn't use.
 */
import { AID_STOP_PLANS } from '../../config/aidQuests'
import { SAILORS_TO_SAIL } from '../../config/port'
import type { GameState } from '../../core/gameState'
import { isPortOpen } from '../../map/townUnlocks'
import { captainCanSail } from '../../port/captains'
import type { PortShip } from '../../port/port'
import type { AidDetails, AidRun } from './aidQuest'

/** True when the route sails at all (naval, or naval first and then over land). */
export const sailsBySea = (aid: AidDetails): boolean => {
  return aid.route !== 'ground'
}

/** The ships in port that would sail with an aid quest: every one with a sailor aboard whose captain can go. */
export const aidFleet = (state: GameState): PortShip[] => {
  return state.port.ships.filter((ship) => ship.crew >= SAILORS_TO_SAIL && captainCanSail(state, ship))
}

/** True when a transport is among those ships (only transports carry the cargo). */
const hasTransport = (ships: readonly PortShip[]): boolean => {
  return ships.some((ship) => ship.kind === 'transport')
}

/**
 * Why this aid quest can't start now, like "Needs 60 more food", or null when it can:
 * enough food and medicine in the kingdom, and for a sea route the port open with a crewed transport in port.
 */
export const aidStartBlock = (state: GameState, aid: AidDetails): string | null => {
  const { food, medicine } = state.map.supplies
  if (food < aid.cargo.food) return `Needs ${aid.cargo.food - food} more food`
  if (medicine < aid.cargo.medicine) return `Needs ${aid.cargo.medicine - medicine} more medicine`
  if (!sailsBySea(aid)) return null
  if (!isPortOpen(state.map)) return 'Needs the port town open'
  if (!hasTransport(aidFleet(state))) return 'Needs a crewed transport in port'
  return null
}

/**
 * Takes the cargo out of the kingdom (and, for a sea route, the ships out of port), and gives
 * back the state and the quest's aid run. Check aidStartBlock first: this doesn't.
 */
export const takeAidCargo = (state: GameState, aid: AidDetails): { state: GameState; run: AidRun } => {
  const ships = sailsBySea(aid) ? aidFleet(state) : []
  const supplies = { ...state.map.supplies, food: state.map.supplies.food - aid.cargo.food, medicine: state.map.supplies.medicine - aid.cargo.medicine }
  const port = { ...state.port, ships: state.port.ships.filter((ship) => !ships.includes(ship)) }
  const run: AidRun = { ...aid, plan: [...AID_STOP_PLANS[aid.route]], carried: { ...aid.cargo }, ships, seaBattle: null, lost: false }
  return { state: { ...state, map: { ...state.map, supplies }, port }, run }
}
