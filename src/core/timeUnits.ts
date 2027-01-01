/**
 * Time units. The game's clocks count in milliseconds since 1970 (like Date.now()),
 * so a number like "30 minutes" in a config file is written as 30 * MILLISECONDS_PER_MINUTE.
 * These never change, so they live here and not in src/config/.
 */

/** How many milliseconds make one second. */
export const MILLISECONDS_PER_SECOND = 1000
/** How many seconds make one minute. */
export const SECONDS_PER_MINUTE = 60
/** How many minutes make one hour. */
export const MINUTES_PER_HOUR = 60
/** How many seconds make one hour (3,600). */
export const SECONDS_PER_HOUR = MINUTES_PER_HOUR * SECONDS_PER_MINUTE
/** How many milliseconds make one minute (60,000). */
export const MILLISECONDS_PER_MINUTE = SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND
/** How many milliseconds make one hour (3,600,000). */
export const MILLISECONDS_PER_HOUR = MINUTES_PER_HOUR * MILLISECONDS_PER_MINUTE

/** Milliseconds as whole minutes, rounded to the nearest one, like 600,000 -> 10. */
export const wholeMinutesIn = (ms: number): number => {
  return Math.round(ms / MILLISECONDS_PER_MINUTE)
}
