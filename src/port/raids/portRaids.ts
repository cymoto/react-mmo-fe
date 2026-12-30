/**
 * Pirate raids on the port (n: "2 raids per 24 hours").
 *
 * - When: the day is split into PORT_RAIDS_PER_DAY equal windows (two 12-hour
 *   windows), and each window gets one raid at a time picked at random inside it.
 * - How strong: like a trip's pirates, from the value of what's in the port's
 *   stockpile (see port/cargo.ts), but never below PORT_RAID_MIN_CR.
 * - Who defends: the ships in port (with their crew and riflemen) and the wall
 *   cannons (n). Ships away on a trade trip don't. If they're stronger than the
 *   pirates the raid is beaten off by itself, like a trip's fight (see naval/fleets/fleetStrength.ts).
 *   For that, each wall cannon counts as a ship with one cannon and WALL_CANNON_HP
 *   hull points and nobody aboard.
 */
import {
  PORT_RAID_MIN_CR,
  PORT_RAIDS_PER_DAY,
  SHIP_STRENGTH_PER_CANNON,
  SHIP_STRENGTH_PER_HULL,
  WALL_CANNON_HP,
} from '../../config/port'
import type { SeededDice } from '../../core/random'
import type { FleetShip } from '../../naval/fleets/fleetBattles'
import { fleetStrength } from '../../naval/fleets/fleetStrength'
import type { Resources } from '../../map/resources'
import { challengeRating } from '../cargo'
import { hours } from '../port'

/** How long one raid window is: a day shared out among the raids (12 hours for 2 raids a day). */
export const RAID_WINDOW_MS = hours(24) / PORT_RAIDS_PER_DAY

/** The next raid: at a random moment inside the window after the one `time` is in. Rolls the dice once. */
export const nextRaidTimeAfter = (time: number, dice: SeededDice): number => {
  const nextWindowStarts = (Math.floor(time / RAID_WINDOW_MS) + 1) * RAID_WINDOW_MS
  return nextWindowStarts + Math.floor(dice.next() * RAID_WINDOW_MS)
}

/** How strong a raid on this stockpile is: its challenge rating, but never below PORT_RAID_MIN_CR. */
export const raidChallengeRating = (stockpile: Resources): number => {
  return Math.max(PORT_RAID_MIN_CR, challengeRating(stockpile))
}

/** One wall cannon's strength: a one-cannon ship with WALL_CANNON_HP hull and nobody aboard. */
export const wallCannonStrength = (): number => {
  return SHIP_STRENGTH_PER_CANNON + WALL_CANNON_HP * SHIP_STRENGTH_PER_HULL
}

/** The port's strength in a raid: its ships in port and its wall cannons. */
export const portDefenseStrength = (ships: readonly FleetShip[], wallCannons: number): number => {
  return fleetStrength([...ships]) + wallCannons * wallCannonStrength()
}

/** True when the port's ships and wall cannons are stronger than the pirates, so the raid is beaten off by itself. */
export const defenseSettlesItself = (ships: readonly FleetShip[], wallCannons: number, pirates: FleetShip[]): boolean => {
  return portDefenseStrength(ships, wallCannons) > fleetStrength(pirates)
}

/** True when the port has anything to fight with: a ship in port or a wall cannon. */
export const hasDefense = (ships: readonly FleetShip[], wallCannons: number): boolean => {
  return ships.length > 0 || wallCannons > 0
}
