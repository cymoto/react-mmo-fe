/**
 * How long the naval playback pieces take, in milliseconds at normal fight
 * speed (the Settings fight speed stretches or squeezes them, like the land fight card).
 *
 * playbackBeatsMs says when, inside one event's playback, each "beat" that shows a loss
 * comes: each cannonball landing, the men falling on the rifle card, the boarding's result.
 * The board drops a ship's hull, crew and riflemen at those beats (see lossesAsShown.ts and
 * usePlaybackBeats.ts), so the bars never drop before the playback shows the hit.
 */
import { BALL_FLIGHT_MS, BALL_GAP_MS, BOARDING_MS, IMPACT_MS, RIFLE_NO_REPLY_CLOSE_MS, SHOT_LINGER_MS } from '../../../config/naval'
import type { NavalEvent } from '../../../naval/events'

// The tunable times live in the naval config, beside the rest of the sea battle's numbers.
export { BALL_FLIGHT_MS, BALL_GAP_MS, BOARDING_MS, IMPACT_MS, RIFLE_NO_REPLY_CLOSE_MS, SHOT_LINGER_MS }

/** The rifle card's beats: the attackers fire, their targets fall, the survivors fire back, they fall, the card closes. */
export const RIFLE_BEATS_MS = { attackersFire: 600, defendersFall: 900, replyFire: 1600, attackersFall: 1900, close: 2700 }
/** When the boarding banner shows the result (taken or driven back): halfway through. */
export const BOARDING_REVEAL_MS = BOARDING_MS / 2

/** When cannonball number `index` (0 = the first fired) lands. */
export const ballLandsAtMs = (index: number): number => {
  return BALL_FLIGHT_MS + BALL_GAP_MS * index
}

/**
 * When each beat of the event's playback comes, in order (ms at normal speed from the event's start):
 * a broadside's balls landing, one beat each; a rifle card's targets falling, then (if they shot
 * back) the shooters falling; a boarding's result being shown. A sail, or a boarding starting, has none.
 */
export const playbackBeatsMs = (event: NavalEvent): number[] => {
  switch (event.kind) {
    case 'broadside':
      return Array.from({ length: event.cannons }, (_, index) => ballLandsAtMs(index))
    case 'rifles':
      return event.reply ? [RIFLE_BEATS_MS.defendersFall, RIFLE_BEATS_MS.attackersFall] : [RIFLE_BEATS_MS.defendersFall]
    case 'boarding':
      return event.outcome === 'starts' ? [] : [BOARDING_REVEAL_MS]
    case 'sail':
      return []
  }
}
