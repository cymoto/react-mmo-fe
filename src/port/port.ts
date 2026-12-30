/**
 * The port town on the shore at the left of the main map (n, Dec 25).
 *
 * It has only port buildings: the Shipyard (builds ships, hires sailors and
 * riflemen) and the Merchant Corps (sends trade trips). Wall cannons guard its
 * beach. Pirates stop trade trips at sea and raid the port twice a day.
 *
 * The port is plain data inside the game state (state.port), so it saves with
 * the game. It keeps its own clock and its own seeded dice (like the mail), so
 * adding the port didn't change how the map, the inn or the quests roll.
 *
 * What lives where:
 * - this file: the port's shape and small helpers,
 * - cargo.ts: what a pile of resources is worth and how dangerous it is,
 * - tradeTrips.ts: one trip at sea,
 * - raids/navalFights.ts: fights waiting for the player (a trip stopped by pirates, a raid),
 * - raids/portRaids.ts: when pirates raid and whether the port beats them off by itself,
 * - portClock.ts: time passing at the port,
 * - portActions.ts: what the player does at the port,
 * - captains.ts: the heroes who captain the port's ships,
 * - raids/navalFightBattles.ts: fighting a naval fight out.
 */
import { MAP_LOG_LINES } from '../config/map'
import { SHIP_KINDS, type PortBuildingKind, type ShipKind } from '../config/port'
import type { GameState } from '../core/gameState'
import type { FleetShip } from '../naval/fleets/fleetBattles'
import { emptyResources, type Resources } from '../map/resources'
import type { NavalFight, NavalFightResult } from './raids/navalFights'
import type { TradeTrip } from './tradeTrips'

/** One hour in milliseconds (the port's times are all in milliseconds since 1970). */
export const MS_PER_HOUR = 3_600_000

/** `count` hours in milliseconds. */
export const hours = (count: number): number => {
  return count * MS_PER_HOUR
}

/**
 * A ship the port owns: its kind, the sailors (crew) and riflemen aboard, its name, and its
 * captain: the id of the hero who captains it, or null for none (see captains.ts).
 */
export type PortShip = FleetShip & { name: string; captain: string | null }

/** A ship the Shipyard is building. Ships are built one at a time, in the order they were ordered. */
export interface ShipOrder {
  kind: ShipKind
  /** When the Shipyard starts on it (right away, or when the ship before it is done). */
  startsAt: number
  /** When it's done and joins the ships in port. */
  doneAt: number
}

export interface Port {
  /** Which port buildings are built (one of each at most). */
  buildings: Record<PortBuildingKind, boolean>
  /** Wall cannons on the beach wall (0 up to SEA_ROWS, one a row in a raid). */
  wallCannons: number
  /** Ships in port right now (ships on a trade trip are on the trip instead). */
  ships: PortShip[]
  /** Ships the Shipyard is building, first one first. */
  shipOrders: ShipOrder[]
  /** Sailors and riflemen hired at the Shipyard, waiting in port for a ship. */
  sailors: number
  riflemen: number
  /** What trade trips brought back, waiting at the port to be moved home (pirate raids are after it). */
  stockpile: Resources
  /** Trade trips at sea. */
  trips: TradeTrip[]
  /** When pirates next raid the port. */
  nextRaidAt: number
  /** Naval fights waiting for the player, oldest first. */
  fights: NavalFight[]
  /** How the last naval fight ended, for the battle screen, or null. */
  fightResult: NavalFightResult | null
  /** The moment the port has been worked out up to (milliseconds since 1970). */
  clock: number
  /** The port's own seeded dice seed (see core/random.ts). */
  seed: number
  /** The numbers for the next ship ("s1"), trip ("t1") and naval fight ("n1"), so every id is different. */
  nextShipNumber: number
  nextTripNumber: number
  nextFightNumber: number
  /** What happened at the port lately, newest last. */
  log: string[]
}

/**
 * A new port with nothing built, whose clock starts at `now`.
 * Its first raid time is `now`: the port has nothing to take yet, so that
 * raid passes it by and the next one is rolled (see raids/portRaids.ts).
 */
export const newPort = (now: number, seed: number): Port => {
  return {
    buildings: { shipyard: false, merchantCorps: false },
    wallCannons: 0,
    ships: [],
    shipOrders: [],
    sailors: 0,
    riflemen: 0,
    stockpile: emptyResources(),
    trips: [],
    nextRaidAt: now,
    fights: [],
    fightResult: null,
    clock: now,
    // ">>> 0" turns the seed into a whole number from 0 up, the kind the dice use.
    seed: seed >>> 0,
    nextShipNumber: 1,
    nextTripNumber: 1,
    nextFightNumber: 1,
    log: [],
  }
}

/** The game state with a changed port. */
export const withPort = (state: GameState, port: Port): GameState => {
  return { ...state, port }
}

/** The port with one more line of news, keeping only the newest MAP_LOG_LINES lines. */
export const withPortLog = (port: Port, line: string): Port => {
  return { ...port, log: [...port.log, line].slice(-MAP_LOG_LINES) }
}

/** The ship in port with this id, or undefined (an action could name any id). */
export const findPortShip = (port: Port, id: string): PortShip | undefined => {
  return port.ships.find((ship) => ship.id === id)
}

/** The port with this ship swapped for a changed copy (matched by id). */
export const replacePortShip = (port: Port, changed: PortShip): Port => {
  return { ...port, ships: port.ships.map((ship) => (ship.id === changed.id ? changed : ship)) }
}

/** A newly built ship: no one aboard yet and no captain, named after its kind and number, like "Escort 3". */
export const newPortShip = (kind: ShipKind, number: number): PortShip => {
  return { id: `s${number}`, kind, crew: 0, riflemen: 0, name: `${SHIP_KINDS[kind].name} ${number}`, captain: null }
}

/** The ships' names, joined for a line of news, like "Escort 1, Transport 2". */
export const shipNames = (ships: readonly { name?: string }[]): string => {
  return ships.map((ship) => ship.name ?? 'a ship').join(', ')
}
