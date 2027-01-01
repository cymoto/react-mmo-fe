/**
 * Filling in the open towns for a save from before the map kept them.
 *
 * A boss quest now names the town it opens, so the map keeps a list of the open towns
 * (map.openTowns, see map/townUnlocks.ts). A save written before that list only counts
 * its boss wins (map.bossWins), which opened towns in one fixed order. This works out the
 * towns those wins opened (see map/oldSaveTowns.ts) and writes them in, so they stay open
 * and the other towns get quests that name them.
 *
 * It runs on every save as it's read (see saveFormat.ts), so it needs no new save version.
 * A save that already has the list keeps it exactly, and anything that doesn't look like a
 * map is left as it was (the save's shape is checked afterwards).
 */
import { openTownIds } from '../../map/townUnlocks'
import type { WorldMap } from '../../map/worldMap'
import { isRecord } from './saveData'

/** The save with map.openTowns filled in from its boss wins when it's missing. Anything else passes through. */
export const withOpenTowns = (data: unknown): unknown => {
  if (!isRecord(data) || !isOldMap(data.map)) return data
  // isOldMap checked the two fields openTownIds reads, so the map can be read as one ("as" tells TypeScript so).
  return { ...data, map: { ...data.map, openTowns: openTownIds(data.map as unknown as WorldMap) } }
}

/** True for a map with villages and a count of boss wins, but no list of open towns yet. */
const isOldMap = (map: unknown): map is Record<string, unknown> => {
  return isRecord(map) && map.openTowns === undefined && Array.isArray(map.villages) && map.villages.every(isRecord) && typeof map.bossWins === 'number'
}
