/**
 * For screens where clicking something opens its panel, and clicking the
 * same thing again closes it (like villages and convoys on the Map).
 * The screen keeps the open id in useState and sets it to what this returns.
 */

/** Clicking what's already open closes it (null); clicking anything else opens that instead. */
export const toggleOpen = (openId: string | null, clicked: string): string | null => {
  return clicked === openId ? null : clicked
}
