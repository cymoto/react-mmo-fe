/**
 * Save upgrade for version 33: the default convoy escort (see ../saveUpgrades.ts for how the
 * steps run, one version at a time).
 */
import { DEFAULT_ESCORT } from '../../../config/garrison'
import { eachRecord, isRecord, type SaveData } from '../saveData'

/**
 * Version 33 made every convoy take 1 of each troop by default (n: "default to sending 1 of
 * each soldier type with each convoy"). A village whose escort is still all 0 never had it set,
 * so it gets the default. A village where the player picked an escort keeps it.
 */
export function upgradeToVersion33(data: SaveData): SaveData {
  const map = isRecord(data.map) ? { ...data.map, villages: eachRecord(data.map.villages, withDefaultEscort) } : data.map
  return { ...data, map, version: 33 }
}

/** The village with the default escort if it had none set (every count 0, or no escort at all). */
function withDefaultEscort(village: SaveData): SaveData {
  return hasNoEscort(village.escort) ? { ...village, escort: { ...DEFAULT_ESCORT } } : village
}

/** True when no troop at all is set to ride with convoys. */
function hasNoEscort(escort: unknown): boolean {
  return !isRecord(escort) || Object.values(escort).every((count) => !count)
}
