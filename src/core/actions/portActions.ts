/**
 * Actions at the port town: its buildings, wall cannons, ships and their crews,
 * trade trips, the stockpile, and the naval fights with pirates. Their rules are
 * in port/portActions.ts and port/raids/navalFightBattles.ts.
 */
import type { PortBuildingKind, ShipKind } from '../../config/port'
import type { Resources } from '../../map/resources'
import type { NavalCommand } from '../../naval/commands'

/** Build one of the port's buildings (the Shipyard or the Merchant Corps; one of each at most). */
export interface BuildPortBuildingAction {
  type: 'buildPortBuilding'
  building: PortBuildingKind
  player: string
}

/** Build one more wall cannon on the beach wall (at most one a row of the naval map). */
export interface BuildWallCannonAction {
  type: 'buildWallCannon'
  player: string
}

/** Order a ship at the Shipyard. It's paid now and done after its kind's build hours (ships are built one at a time). */
export interface OrderShipAction {
  type: 'orderShip'
  kind: ShipKind
  now: number
  player: string
}

/** Hire sailors or riflemen at the Shipyard. They wait in port for a ship. */
export interface HirePortCrewAction {
  type: 'hirePortCrew'
  role: 'sailor' | 'rifleman'
  /** How many to hire (1 or more). */
  count: number
  player: string
}

/**
 * Set how many sailors (crew) and riflemen are aboard a ship in port. Men taken
 * off go back to wait in port; men put aboard come from those waiting.
 */
export interface CrewShipAction {
  type: 'crewShip'
  /** The ship's id, like "s2". */
  ship: string
  crew: number
  riflemen: number
  player: string
}

/**
 * Make a hero the captain of a ship in port, or (hero null) leave it with none.
 * A ship with no hero sails with the default captain (see port/captains.ts).
 */
export interface AssignCaptainAction {
  type: 'assignCaptain'
  /** The ship's id, like "s2". */
  ship: string
  /** The hero's (adventurer's) id, like "a3", or null for no captain. */
  hero: string | null
  player: string
}

/** Send a trade trip from the Merchant Corps: this cargo (from the kingdom) on these ships in port, with their crew. */
export interface StartTradeTripAction {
  type: 'startTradeTrip'
  /** How much of each resource to send (one left out is 0). */
  cargo: Partial<Resources>
  /** The ids of the ships to send (1 or more, each with at least one sailor). */
  ships: string[]
  now: number
  player: string
}

/** Move everything in the port's stockpile home to the kingdom. */
export interface ShipStockpileHomeAction {
  type: 'shipStockpileHome'
  player: string
}

/** Start the battle of a naval fight waiting in the Mail. Only one naval battle runs at a time. */
export interface StartNavalFightAction {
  type: 'startNavalFight'
  /** The naval fight's id, like "n2". */
  fight: string
  player: string
}

/** One of the player's orders in a naval fight's battle (sail, fire, board, end turn...; see naval/commands.ts). */
export interface NavalFightCommandAction {
  type: 'navalFightCommand'
  fight: string
  command: NavalCommand
  player: string
}

/** The player has seen how the last naval fight ended, so its screen closes. */
export interface DismissNavalFightResultAction {
  type: 'dismissNavalFightResult'
  player: string
}
