/**
 * Helpers for reading a save as plain data.
 *
 * A save comes back from storage as JSON, which could be anything: an old
 * version, a half-written file, or text that isn't a save at all. So before
 * the game trusts it, saveFormat.ts, its upgrades (saveUpgrades.ts) and the fill-ins it
 * runs (missingTroopKinds.ts, missingBuildingKinds.ts, missingResourceKinds.ts, missingHeroLooks.ts) look at it as "unknown" data and check
 * each part before changing it.
 *
 * Every helper here leaves data it doesn't understand exactly as it was.
 */

/** A save (or a part of one) as plain data, before it's checked to be a GameState. */
export type SaveData = Record<string, unknown>

/** True for a plain object like { version: 1 } (not null, not a number or text). */
export const isRecord = (data: unknown): data is SaveData => {
  return typeof data === 'object' && data !== null
}

/**
 * Runs `change` on every plain object in a saved list, like each adventurer
 * on the roster. Other items in the list stay as they are, and anything
 * that isn't a list at all passes through untouched.
 */
export const eachRecord = (list: unknown, change: (item: SaveData) => unknown): unknown => {
  if (!Array.isArray(list)) return list
  return list.map((item) => (isRecord(item) ? change(item) : item))
}
