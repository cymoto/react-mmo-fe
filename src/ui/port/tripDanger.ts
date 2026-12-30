/**
 * How dangerous a trade trip looks before it sails, for the Merchant Corps panel.
 *
 * The cargo's value gives a challenge rating (port/cargo.ts). Every hour at sea
 * pirates may come, rolled from that rating, and the trip beats them off by
 * itself only when its fleet is stronger (naval/fleets/fleetStrength.ts). Each fleet is
 * rolled at random, so this shows the strength of a typical one: the average of
 * a few fleets rolled with fixed seeds (so the number doesn't jump around).
 */
import { SeededDice } from '../../core/random'
import type { Resources } from '../../map/resources'
import type { FleetShip } from '../../naval/fleets/fleetBattles'
import { fleetStrength } from '../../naval/fleets/fleetStrength'
import { pirateFleetFor } from '../../naval/fleets/pirateFleets'
import { challengeRating } from '../../port/cargo'

/** How many pirate fleets are rolled to find a typical one's strength. */
const TYPICAL_FLEET_ROLLS = 20

export interface TripDanger {
  /** The cargo's challenge rating (0: pirates leave it alone). */
  rating: number
  /** The strength of the ships being sent. */
  ours: number
  /** The strength of a typical pirate fleet for that rating, to one decimal. */
  theirs: number
}

/** The danger of sending this cargo on these ships. */
export const tripDanger = (cargo: Resources, ships: FleetShip[]): TripDanger => {
  const rating = challengeRating(cargo)
  return { rating, ours: roundToTenth(fleetStrength(ships)), theirs: typicalPirateStrength(rating) }
}

/** The average strength of TYPICAL_FLEET_ROLLS pirate fleets for this rating, to one decimal. */
export const typicalPirateStrength = (rating: number): number => {
  let total = 0
  for (let seed = 1; seed <= TYPICAL_FLEET_ROLLS; seed++) total += fleetStrength(pirateFleetFor(rating, new SeededDice(seed)))
  return roundToTenth(total / TYPICAL_FLEET_ROLLS)
}

/** The danger in one line, like "Pirate danger: rating 3. Your fleet 20 vs pirates about 9.4: likely to beat them off". */
export const dangerText = (danger: TripDanger): string => {
  if (danger.rating === 0) return 'No pirate danger'
  const verdict = danger.ours > danger.theirs ? 'likely to beat them off' : 'likely stopped, and you fight it out'
  return `Pirate danger: rating ${danger.rating}. Your fleet ${danger.ours} vs pirates about ${danger.theirs}: ${verdict}`
}

const roundToTenth = (value: number): number => {
  return Math.round(value * 10) / 10
}
