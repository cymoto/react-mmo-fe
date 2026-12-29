/**
 * Filling in building kinds a save doesn't know about yet.
 *
 * Each village in a save holds "how many of each kind of building" it has.
 * When a new kind of building is added (like the hospital and the community
 * center), a save written before it has no number for that kind, and adding
 * a missing number gives NaN ("not a number"). A missing kind just means none
 * of them, so this fills each village's count in with 0 for every kind it's missing.
 *
 * It runs on every save as it's read (see saveFormat.ts), after any version
 * upgrades, so a new building kind needs no new save version. Counts that are
 * already there are kept exactly, and anything that isn't a plain object is
 * left as it was (the save's shape is checked afterwards).
 */
import { BUILDING_KINDS } from '../../map/resources'
import { eachRecord, isRecord } from './saveData'

/** The save with every village given a count for every kind of building (missing kinds as 0). Anything else passes through. */
export const withEveryBuildingKind = (data: unknown): unknown => {
  if (!isRecord(data) || !isRecord(data.map)) return data
  const villages = eachRecord(data.map.villages, (village) => ({ ...village, buildings: fullCount(village.buildings) }))
  return { ...data, map: { ...data.map, villages } }
}

/** One village's building counts with 0 for each kind it's missing, or what was there if it isn't a count at all. */
const fullCount = (count: unknown): unknown => {
  return isRecord(count) ? { ...noBuildings(), ...count } : count
}

/** A count of 0 for every kind of building. */
const noBuildings = (): Record<string, number> => {
  return Object.fromEntries(BUILDING_KINDS.map((kind) => [kind, 0]))
}
