/**
 * Convoys: carts that carry a village's resources to the kingdom.
 *
 * Every village sends one on the hour with everything above its stockpile.
 * A convoy takes a while to travel its road (longer roads take longer), and
 * its load reaches the kingdom only when it arrives. On the way it can be
 * robbed (see raids.ts). The numbers are in src/config/map.ts.
 */
import { CONVOY_SECONDS_PER_UNIT, KINGDOM_SPOT, VILLAGE_SPOTS } from '../../config/map'
import type { Resources } from './resources'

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

/** How many seconds a convoy takes to reach the kingdom from the village at this place in the list. */
export function tripSeconds(villageIndex: number): number {
  const spot = VILLAGE_SPOTS[villageIndex]
  const roadLength = Math.hypot(spot.x - KINGDOM_SPOT.x, spot.y - KINGDOM_SPOT.y)
  return Math.round(roadLength * CONVOY_SECONDS_PER_UNIT)
}

/** How far along its road a convoy is at this moment: 0 just leaving, 1 arrived. Screens use it to draw the cart. */
export function convoyProgress(convoy: Convoy, now: number): number {
  const share = (now - convoy.leftAt) / (convoy.arrivesAt - convoy.leftAt)
  return Math.min(1, Math.max(0, share))
}
