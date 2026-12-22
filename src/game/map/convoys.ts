/**
 * Convoys: carts that carry a village's resources to the kingdom.
 *
 * Every village sends one every 30 minutes with everything above its stockpile.
 * A convoy spends 30 minutes on the road (less with stables in its village),
 * and its load reaches the kingdom only when it arrives. On the way it can be
 * robbed (see raids.ts). The numbers are in src/config/map.ts.
 */
import { CONVOY_MIN_TRIP_SECONDS, CONVOY_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../config/map'
import type { Resources } from './resources'
import type { Village } from './villages'

export interface Convoy {
  /** "c1", "c2"... */
  id: string
  /** The id of the village it left from. */
  village: string
  load: Resources
  /** When it left and when it gets to the kingdom (milliseconds since 1970). */
  leftAt: number
  arrivesAt: number
}

/**
 * How many seconds a convoy from this village takes to reach the kingdom.
 * Each stable there cuts the trip by a share (STABLE_TRIP_KEEP), down to CONVOY_MIN_TRIP_SECONDS.
 */
export function tripSeconds(village: Village): number {
  const sped = CONVOY_TRIP_SECONDS * STABLE_TRIP_KEEP ** village.buildings.stable
  return Math.max(CONVOY_MIN_TRIP_SECONDS, Math.round(sped))
}

/** How far along its road a convoy is at this moment: 0 just leaving, 1 arrived. Screens use it to draw the cart. */
export function convoyProgress(convoy: Convoy, now: number): number {
  const share = (now - convoy.leftAt) / (convoy.arrivesAt - convoy.leftAt)
  return Math.min(1, Math.max(0, share))
}
