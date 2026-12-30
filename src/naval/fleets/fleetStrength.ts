/**
 * Fleet strength: whether a fight at sea settles itself without a battle
 * (n: a fleet stronger than the pirates wins by itself). Every number is in config/port.ts.
 */
import { SHIP_KINDS, SHIP_STRENGTH_PER_CANNON, SHIP_STRENGTH_PER_HULL, STRENGTH_PER_RIFLEMAN, STRENGTH_PER_SAILOR, type ShipKind, type ShipKindInfo } from '../../config/port'
import type { FleetShip } from './fleetBattles'

/** A kind's numbers (cannons, hull...). */
const infoOf = (kind: ShipKind): ShipKindInfo => {
  return SHIP_KINDS[kind]
}

/** One ship's strength: its kind's cannons and hull, and the sailors and riflemen aboard (numbers in config/port.ts). */
const shipStrength = (ship: FleetShip): number => {
  const info = infoOf(ship.kind)
  const guns = info.cannons * SHIP_STRENGTH_PER_CANNON + info.hull * SHIP_STRENGTH_PER_HULL
  return guns + ship.crew * STRENGTH_PER_SAILOR + ship.riflemen * STRENGTH_PER_RIFLEMAN
}

/** A whole fleet's strength: every ship's strength added up. */
export const fleetStrength = (ships: FleetShip[]): number => {
  return ships.reduce((sum, ship) => sum + shipStrength(ship), 0)
}

/** True when the player's fleet is stronger than the pirates', so the fight is won without a battle (n). */
export const settlesItself = (playerFleet: FleetShip[], pirateFleet: FleetShip[]): boolean => {
  return fleetStrength(playerFleet) > fleetStrength(pirateFleet)
}

