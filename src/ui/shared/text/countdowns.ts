/**
 * Small helpers for the countdowns the screens show ("New recruits in 3
 * minutes", "Convoy in 42:07"). They only do arithmetic on times in
 * milliseconds, so they're easy to test.
 *
 * The screens pass the game's own idea of "now" (state.lastTickAt, or the
 * map's clock) rather than Date.now(). Those move forward with every tick,
 * so the countdown keeps going down while the page is open.
 */
import { CONVOY_EVERY_MS } from '../../../config/map'

/** Whole seconds from `now` until `moment`, rounded up, and never below 0 (a moment already past is 0). */
export const secondsUntil = (moment: number, now: number): number => {
  return Math.max(0, Math.ceil((moment - now) / 1000))
}

/** Milliseconds until the next convoys leave their villages. They all leave together, every CONVOY_EVERY_MS. */
export const msUntilNextConvoy = (clock: number): number => {
  return CONVOY_EVERY_MS - (clock % CONVOY_EVERY_MS)
}

/** The same as msUntilNextConvoy, in whole seconds (rounded up). */
export const secondsUntilNextConvoy = (clock: number): number => {
  return Math.ceil(msUntilNextConvoy(clock) / 1000)
}

/** Milliseconds as a short clock-style countdown, like "42:07" (minutes, then two-digit seconds). */
export const clockCountdown = (ms: number): string => {
  // A time already past (or not a number) is 0:00, never "-1:-1".
  const totalSeconds = ms > 0 ? Math.ceil(ms / 1000) : 0
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}
