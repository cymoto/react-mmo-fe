/**
 * Counting seconds between two moments. The game's clock is in milliseconds
 * since 1970 (like Date.now()), but income and upkeep are counted per second.
 */

/** How many milliseconds make one second. */
export const MILLISECONDS_PER_SECOND = 1000

/** The seconds between two moments, with any part of a second kept (negative if `to` is earlier). */
export const secondsBetween = (from: number, to: number): number => {
  return (to - from) / MILLISECONDS_PER_SECOND
}

/** How many whole seconds fit between two moments (rounded down; negative if `to` is earlier). */
export const wholeSecondsBetween = (from: number, to: number): number => {
  return Math.floor(secondsBetween(from, to))
}
