/**
 * Helpers for reading a save as plain data.
 *
 * A save comes back from storage as JSON, which could be anything: an old
 * version, a half-written file, or text that isn't a save at all. So before
 * the game trusts it, saveFormat.ts and saveUpgrades.ts look at it as
 * "unknown" data and check each part before changing it. These helpers do
 * the checking and changing that many upgrades share, so each upgrade only
 * says what's new in its version.
 *
 * Every helper here leaves data it doesn't understand exactly as it was.
 */

/** A save (or a part of one) as plain data, before it's checked to be a GameState. */
export type SaveData = Record<string, unknown>

/** True for a plain object like { version: 1 } (not null, not a number or text). */
export function isRecord(data: unknown): data is SaveData {
  return typeof data === 'object' && data !== null
}

/**
 * Runs `change` on every plain object in a saved list, like each adventurer
 * on the roster. Other items in the list stay as they are, and anything
 * that isn't a list at all passes through untouched.
 */
export function eachRecord(list: unknown, change: (item: SaveData) => unknown): unknown {
  if (!Array.isArray(list)) return list
  return list.map((item) => (isRecord(item) ? change(item) : item))
}

/**
 * The quest under way, with `change` run on its battle. A quest that isn't
 * a plain object, or has no battle going, passes through untouched.
 */
export function withBattle(quest: unknown, change: (battle: SaveData) => SaveData): unknown {
  if (!isRecord(quest) || !isRecord(quest.battle)) return quest
  return { ...quest, battle: change(quest.battle) }
}

/**
 * The save moved up to `version`, with `change` run on the battle under way
 * (if there is one). Most battle upgrades are just this plus what they add.
 */
export function upgradeBattle(data: SaveData, version: number, change: (battle: SaveData) => SaveData): SaveData {
  return { ...data, version, activeQuest: withBattle(data.activeQuest, change) }
}

/** The battle with `change` run on each of its units. A battle with no list of units stays as it is. */
export function eachUnit(battle: SaveData, change: (unit: SaveData) => SaveData): SaveData {
  if (!Array.isArray(battle.units)) return battle
  return { ...battle, units: eachRecord(battle.units, change) }
}

/** The battle with `change` run on its grid map. A battle with no map stays as it is. */
export function withBattleMap(battle: SaveData, change: (map: SaveData) => SaveData): SaveData {
  if (!isRecord(battle.map)) return battle
  return { ...battle, map: change(battle.map) }
}

/** True when the world map is a plain object with a list of villages. */
export function hasVillageList(map: unknown): map is SaveData & { villages: unknown[] } {
  return isRecord(map) && Array.isArray(map.villages)
}

/** The world map with `change` run on each village. A map with no list of villages passes through untouched. */
export function eachVillage(map: unknown, change: (village: SaveData) => SaveData): unknown {
  if (!hasVillageList(map)) return map
  return { ...map, villages: eachRecord(map.villages, change) }
}

/** A number from a save, or `fallback` when that part of the save is missing or isn't a number. */
export function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' ? value : fallback
}
