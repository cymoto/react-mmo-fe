/**
 * One small guard for the quick-time games' clocks (aim, strike, spell circle).
 *
 * Their time comes from the browser (performance.now and animation frames). A browser can
 * stamp a frame a touch before the game began, so the time passed can come out just under 0,
 * and a broken sum can give NaN ("not a number"). The sea battle's ship glide once crashed the
 * whole page on such a time, so every game function that turns a time into a place runs its
 * time through startedMs first: anything under 0, or not a number, counts as the very start.
 */

/** The milliseconds since the game began, never under 0: a time under 0 or not a number is the start (0). */
export const startedMs = (elapsedMs: number): number => {
  // `elapsedMs >= 0` is false for NaN as well as for a time under 0, so both become 0.
  return elapsedMs >= 0 ? elapsedMs : 0
}
