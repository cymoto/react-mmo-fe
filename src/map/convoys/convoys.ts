/**
 * Convoys: carts that carry a village's resources to the kingdom.
 *
 * Every village sends one every 30 minutes with everything above its stockpile.
 * A convoy spends 1.5 hours on the road (less with stables in its village),
 * and its load reaches the kingdom only when it arrives. On the way it can be
 * robbed (see map/raids/raids.ts). The numbers are in src/config/map.ts.
 */
import { CONVOY_MIN_TRIP_SECONDS, CONVOY_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../config/map'
import { MILLISECONDS_PER_SECOND } from '../../core/timeUnits'
import { noTroops, type TroopCounts } from '../../config/troops'
import type { Resources } from '../resources'
import { hasAnyTroops } from '../garrison/troopCounts'
import type { Village } from '../villages'

/** One convoy on the road. It's plain data, so it saves with the game. */
export interface Convoy {
  /** "c1", "c2"... */
  id: string
  /** The id of the village it left from. */
  village: string
  /** What it carries: whole items only (see excessOver in map/resources.ts). */
  load: Resources
  /**
   * When it left and when it gets to the kingdom (milliseconds since 1970).
   * Time spent frozen by an ambush moves both of them on, so the cart picks
   * up where it stopped (see unfrozen below).
   */
  leftAt: number
  arrivesAt: number
  /** The garrison troops riding with it as escorts (see Village.escort). They go home when it arrives. */
  troops: TroopCounts
  /**
   * When raiders may try for a convoy with troops: halfway along its road
   * (see the world clock). Null once that's past, and always null for a
   * convoy with no troops, which is checked when it arrives instead.
   */
  roadCheckAt: number | null
  /** When an ambush stopped it on the road, or null while it's moving. A frozen convoy waits for its battle (see map/raids/fights.ts). */
  frozenAt: number | null
}

/**
 * A convoy with this id leaving `village` at `leftAt` with `load` (and these
 * troops, none if left out), timed to arrive after the village's trip time.
 */
export const newConvoy = (id: string, village: Village, load: Resources, leftAt: number, troops: TroopCounts = noTroops()): Convoy => {
  const arrivesAt = leftAt + tripSeconds(village) * MILLISECONDS_PER_SECOND
  const roadCheckAt = hasAnyTroops(troops) ? halfway(leftAt, arrivesAt) : null
  return { id, village: village.id, load, leftAt, arrivesAt, troops, roadCheckAt, frozenAt: null }
}

/** The moment halfway between two moments, in whole milliseconds. */
const halfway = (from: number, to: number): number => {
  return from + Math.floor((to - from) / 2)
}

/** True while an ambush holds the convoy where it is. */
export const isFrozen = (convoy: Convoy): boolean => {
  return convoy.frozenAt !== null
}

/** The convoy after raiders let it pass halfway along: it's safe for the rest of its trip. */
export const passedRoadCheck = (convoy: Convoy): Convoy => {
  return { ...convoy, roadCheckAt: null }
}

/** The convoy stopped on the road at `time` by an ambush. It's checked, so raiders won't try for it again. */
export const frozen = (convoy: Convoy, time: number): Convoy => {
  return { ...convoy, frozenAt: time, roadCheckAt: null }
}

/**
 * The convoy moving again at `time` after an ambush was beaten off. It has
 * lost the time it stood still, so when it left and when it arrives both move
 * on by that much (and the cart carries on from where it stopped).
 */
export const unfrozen = (convoy: Convoy, time: number): Convoy => {
  if (convoy.frozenAt === null) return convoy
  const heldFor = Math.max(0, time - convoy.frozenAt)
  return { ...convoy, leftAt: convoy.leftAt + heldFor, arrivesAt: convoy.arrivesAt + heldFor, frozenAt: null }
}

/**
 * How many seconds a convoy from this village takes to reach the kingdom.
 * Each stable there cuts the trip by a share (STABLE_TRIP_KEEP), down to CONVOY_MIN_TRIP_SECONDS.
 */
export const tripSeconds = (village: Village): number => {
  // Each stable keeps only a share of the time, so two stables at 0.9 give 0.9 * 0.9 = 0.81 of the trip.
  const withStables = CONVOY_TRIP_SECONDS * STABLE_TRIP_KEEP ** village.buildings.stable
  return Math.max(CONVOY_MIN_TRIP_SECONDS, Math.round(withStables))
}

/** How far along its road a convoy is at this moment: 0 just leaving, 1 arrived. Screens use it to draw the cart. A frozen convoy stays where it stopped. */
export const convoyProgress = (convoy: Convoy, now: number): number => {
  const timeOnRoad = (convoy.frozenAt ?? now) - convoy.leftAt
  const wholeTrip = convoy.arrivesAt - convoy.leftAt
  // A trip that takes no time is already there (and dividing by 0 would give NaN).
  if (wholeTrip <= 0) return 1
  // A time that isn't a number (NaN) counts as just leaving.
  if (Number.isNaN(timeOnRoad)) return 0
  // Kept between 0 and 1, so a cart is never drawn before its village or past the castle.
  return Math.min(1, Math.max(0, timeOnRoad / wholeTrip))
}
