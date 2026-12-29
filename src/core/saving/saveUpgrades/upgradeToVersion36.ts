/**
 * Version 35 to 36: ship captains arrived (see port/captains.ts). Every ship the port
 * has gets a captain field, set to null (no captain yet): the ships in port, the ships
 * on trade trips, and the ships out fighting a naval fight. A ship that somehow has one
 * already keeps it.
 *
 * The other things version 36 added need no upgrade, because a missing one already means
 * "none": a sea battle's fight on deck (NavalBattle.boarding), a battle ship's captain unit
 * (Ship.captain), and a battle unit's potions and captain mark.
 *
 * Like every upgrade, this must keep doing exactly the same thing forever.
 */
import { eachRecord, isRecord, type SaveData } from '../saveData'

/** A version 35 save with a captain (none) on every port ship. */
export const upgradeToVersion36 = (data: SaveData): SaveData => {
  const port = isRecord(data.port) ? withCaptainsOnShips(data.port) : data.port
  return { ...data, port, version: 36 }
}

/** The port with every ship in port, on a trip, and in a naval fight given a captain field. */
const withCaptainsOnShips = (port: SaveData): SaveData => {
  return {
    ...port,
    ships: withNoCaptain(port.ships),
    trips: eachRecord(port.trips, (trip) => ({ ...trip, ships: withNoCaptain(trip.ships) })),
    fights: eachRecord(port.fights, (fight) => ({ ...fight, ships: withNoCaptain(fight.ships) })),
  }
}

/** Each ship in the list with `captain: null`, unless it has a captain field already. */
const withNoCaptain = (ships: unknown): unknown => {
  return eachRecord(ships, (ship) => ('captain' in ship ? ship : { ...ship, captain: null }))
}
