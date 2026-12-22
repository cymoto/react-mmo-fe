/**
 * Convoys: carts that carry a village's resources to the kingdom.
 *
 * Every village sends one every 30 minutes with everything above its stockpile.
 * A convoy spends 1.5 hours on the road (less with stables in its village),
 * and its load reaches the kingdom only when it arrives. On the way it can be
 * robbed (see raids.ts). The numbers are in src/config/map.ts.
 */
import { CONVOY_MIN_TRIP_SECONDS, CONVOY_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../config/map'
import type { Resources } from './resources'
import type { Village } from './villages'

/** One convoy on the road. It's plain data, so it saves with the game. */
export interface Convoy {
  /** "c1", "c2"... */
  id: string
  /** The id of the village it left from. */
  village: string
  /** What it carries: whole items only (see excessOver in resources.ts). */
  load: Resources
  /** When it left and when it gets to the kingdom (milliseconds since 1970). */
  leftAt: number
  arrivesAt: number
}

/** A convoy with this id leaving `village` at `leftAt` with `load`, timed to arrive after the village's trip time. */
export function newConvoy(id: string, village: Village, load: Resources, leftAt: number): Convoy {
  return { id, village: village.id, load, leftAt, arrivesAt: leftAt + tripSeconds(village) * 1000 }
}

/**
 * How many seconds a convoy from this village takes to reach the kingdom.
 * Each stable there cuts the trip by a share (STABLE_TRIP_KEEP), down to CONVOY_MIN_TRIP_SECONDS.
 */
export function tripSeconds(village: Village): number {
  // Each stable keeps only a share of the time, so two stables at 0.9 give 0.9 * 0.9 = 0.81 of the trip.
  const withStables = CONVOY_TRIP_SECONDS * STABLE_TRIP_KEEP ** village.buildings.stable
  return Math.max(CONVOY_MIN_TRIP_SECONDS, Math.round(withStables))
}

/** How far along its road a convoy is at this moment: 0 just leaving, 1 arrived. Screens use it to draw the cart. */
export function convoyProgress(convoy: Convoy, now: number): number {
  const timeOnRoad = now - convoy.leftAt
  const wholeTrip = convoy.arrivesAt - convoy.leftAt
  // Kept between 0 and 1, so a cart is never drawn before its village or past the castle.
  return Math.min(1, Math.max(0, timeOnRoad / wholeTrip))
}
