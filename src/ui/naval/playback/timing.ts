/**
 * How long the naval playback pieces take, in milliseconds at normal fight
 * speed (the Settings fight speed stretches or squeezes them, like the land fight card).
 */

/** A cannonball's flight from ship to ship. */
export const BALL_FLIGHT_MS = 450
/** The gap between one cannon firing and the next. */
export const BALL_GAP_MS = 120
/** How long the splash or hit shows after a ball lands. */
export const IMPACT_MS = 450
/** How long the damage line stays after the last ball. */
export const SHOT_LINGER_MS = 500

/** The rifle card's beats: the attackers fire, their targets fall, the survivors fire back, they fall, the card closes. */
export const RIFLE_BEATS_MS = { attackersFire: 600, defendersFall: 900, replyFire: 1600, attackersFall: 1900, close: 2700 }
/** The rifle card closes sooner when nobody shoots back. */
export const RIFLE_NO_REPLY_CLOSE_MS = 1800

/** How long the boarding banner shows. */
export const BOARDING_MS = 1600
