/**
 * Ship captains (n): every ship has a captain. The player's captains are heroes from
 * the roster, assigned at the Shipyard; the pirates always have their Pirate Captain.
 * A captain fights on deck when their ship is boarded or boards (see src/naval/boarding/boarding.ts).
 *
 * The rules here (decided for n's plan):
 * - A ship with no hero assigned sails with the default captain (n: "make it so ships don't
 *   need a hero assigned"): a naval officer, weaker than a hero, with a sword and a pistol
 *   (see defaultCaptainUnit in src/battle/boarding/deckCrew.ts). So every ship can go on a
 *   trade trip and defends the port in a raid. The ship's `captain` stays null: the default
 *   captain is only made for each battle, so if he falls on deck he's only knocked out and is
 *   back for the next fight, at no cost.
 * - A hero captains one ship at most.
 * - Your own character can't be a captain: they go on every quest.
 * - A hero away on a quest can't be made a captain (they aren't at the port), and can't
 *   sail off on a trip with their ship until they're back.
 * - A captain can't go on a quest (n), even with their ship in port: take them off the ship
 *   in the Shipyard first. Heroes who were already on a quest when this rule came in keep going.
 * - A hero captaining a ship on a trade trip is "at sea": they can't be let go until the trip
 *   is back (24 hours, or longer if pirates stopped it). The same goes while their ship is out
 *   fighting a pirate raid on the port, until that battle is over.
 * - A hero who falls on deck is only knocked out: nothing happens to the hero.
 * - A ship lost at sea (sunk or taken) frees its captain, who is back at the inn.
 */
import type { AssignCaptainAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { defaultCaptainUnit, heroCaptainUnit } from '../battle/boarding/deckCrew'
import { findAdventurer } from '../heroes/adventurers'
import { isPlayerHero } from '../heroes/playerCharacter'
import type { FleetShip } from '../naval/fleets/fleetBattles'
import { isOnQuest } from '../quests/activeQuest'
import { isHeroBusyScouting } from '../quests/expeditions/scouting/scoutingBusy'
import { findPortShip, replacePortShip, withPortLog, type Port, type PortShip } from './port'

/** True if a hero captains the ship (a ship with none sails with the default captain). */
export const hasCaptain = (ship: PortShip): boolean => {
  return ship.captain !== null && ship.captain !== undefined
}

/** Every ship the port has, wherever it is: in port, on a trade trip, or out fighting a raid. */
const everyPortShip = (port: Port): PortShip[] => {
  return [...port.ships, ...port.trips.flatMap((trip) => trip.ships), ...port.fights.flatMap((fight) => fight.ships)]
}

/** The ship this hero captains, wherever it is, or undefined. */
export const captainOf = (port: Port, heroId: string): PortShip | undefined => {
  return everyPortShip(port).find((ship) => ship.captain === heroId)
}

/**
 * True while the hero captains a ship that's away from port: on a trade trip, out fighting
 * a pirate raid's battle, or carrying an aid quest's cargo. They can't go on a quest or be let go until it's back (otherwise the
 * ship would come back with a captain who isn't there).
 */
export const isAtSea = (state: GameState, heroId: string): boolean => {
  const awayShips = [...state.port.trips.flatMap((trip) => trip.ships), ...state.port.fights.flatMap((fight) => fight.ships), ...aidShips(state)]
  return awayShips.some((ship) => ship.captain === heroId)
}

/** The ships sailing with an aid quest's cargo (see quests/aid/aidStart.ts), or none. */
const aidShips = (state: GameState): PortShip[] => {
  return state.activeQuest?.aid?.ships ?? []
}

/**
 * Why this hero can't go on a quest because they captain a ship, like "Captain of the Gull",
 * or null when they captain no ship. The ship can be in port, on a trip or fighting a raid.
 */
export const captainQuestBlock = (state: GameState, heroId: string): string | null => {
  const ship = captainOf(state.port, heroId)
  return ship ? `Captain of the ${ship.name}` : null
}

/**
 * True if the hero could be made a captain now: on the roster, not your own character, not on a quest,
 * not away with a scouting party (or worn out from one), and not captaining a ship already (in port or away).
 */
export const canCaptain = (state: GameState, heroId: string): boolean => {
  if (!findAdventurer(state.adventurers, heroId) || isPlayerHero(state, heroId) || isHeroBusyScouting(state, heroId)) return false
  return !isOnQuest(state, heroId) && captainOf(state.port, heroId) === undefined && !isAtSea(state, heroId)
}

/**
 * Makes a hero the captain of a ship in port, or (hero null) leaves it with none.
 * Refused without a Shipyard, for a ship not in port, or a hero who can't captain (see canCaptain).
 */
export const assignCaptain = (state: GameState, action: AssignCaptainAction): GameState => {
  const port = state.port
  const ship = findPortShip(port, action.ship)
  if (!port.buildings.shipyard || !ship) return state
  if (action.hero === null) return { ...state, port: replacePortShip(port, { ...ship, captain: null }) }
  if (!canCaptain(state, action.hero)) return state
  const hero = findAdventurer(state.adventurers, action.hero)!
  const captained = withPortLog(replacePortShip(port, { ...ship, captain: hero.id }), `${hero.name} now captains ${ship.name}.`)
  return { ...state, port: captained }
}

/**
 * True if the ship can sail on a trade trip as far as its captain goes: with no hero it sails
 * with the default captain; a hero captain must be on the roster and not away on a quest.
 */
export const captainCanSail = (state: GameState, ship: PortShip): boolean => {
  if (!hasCaptain(ship)) return true
  return findAdventurer(state.adventurers, ship.captain!) !== undefined && !isOnQuest(state, ship.captain!)
}

/** The port with this hero taken off any ship in port (they're leaving the roster). */
export const withoutCaptain = (port: Port, heroId: string): Port => {
  return { ...port, ships: port.ships.map((ship) => (ship.captain === heroId ? { ...ship, captain: null } : ship)) }
}

/**
 * The ships ready for a sea battle: each with its captain's battle unit (the hero at full HP),
 * or the default captain when it has no hero or the hero is no longer on the roster.
 */
export const withCaptainUnits = (state: GameState, ships: readonly PortShip[]): FleetShip[] => {
  return ships.map((ship) => ({ ...ship, captainUnit: captainUnitOf(state, ship) }))
}

/** The ship's captain as a battle unit: its hero's, or else the default captain's. */
const captainUnitOf = (state: GameState, ship: PortShip) => {
  const hero = ship.captain ? findAdventurer(state.adventurers, ship.captain) : undefined
  return hero ? heroCaptainUnit(hero) : defaultCaptainUnit(ship.id)
}
