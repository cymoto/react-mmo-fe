/**
 * Writing a share (a number where 1 means all of it) as a percent for the player to read.
 * The info pages, the village panel and gear descriptions all use it, so they read the same.
 */

/** A share as a whole percent, like 0.25 -> "25%" or 1.5 -> "150%". */
export const percentText = (share: number): string => {
  return `${Math.round(share * 100)}%`
}
