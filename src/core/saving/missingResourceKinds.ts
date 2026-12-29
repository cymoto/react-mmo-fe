/**
 * Filling in resource kinds a save doesn't know about yet.
 *
 * A save holds piles of resources in lots of places: what each village has
 * stored and keeps back, what each convoy carries, the kingdom's supplies,
 * the port's stockpile and trips, what a quest or a battle took along, and so on.
 * When a new kind of resource is added (like food and medicine, from farms and
 * apothecaries), a pile written before it has no number for that kind, and
 * adding a missing number gives NaN ("not a number"), which would break every
 * sum after it. A missing kind just means none of it, so this fills each pile
 * in with 0 for every kind it's missing.
 *
 * Because piles sit in so many places, this doesn't name them one by one: it
 * walks the whole save and treats any plain object holding a number for each
 * of the four oldest supplies (gunpowder, arrows, reverence and crystals) as a
 * pile. Nothing else in a save has all four.
 *
 * It runs on every save as it's read (see saveFormat.ts), after any version
 * upgrades, so a new resource kind needs no new save version. Amounts that are
 * already there are kept exactly, and anything else is left as it was.
 */
import { emptySupplies } from '../../map/resources'
import { isRecord, type SaveData } from './saveData'

/** The supplies every pile has had since the start: finding all four marks a plain object as a pile. */
const OLDEST_SUPPLY_KINDS = ['gunpowder', 'arrows', 'reverence', 'crystals'] as const

/** The save with every pile of resources or supplies in it given every kind (missing kinds as 0). Anything else passes through. */
export const withEveryResourceKind = (data: unknown): unknown => {
  if (Array.isArray(data)) return data.map(withEveryResourceKind)
  if (!isRecord(data)) return data
  const filled = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, withEveryResourceKind(value)]))
  return isPile(filled) ? { ...emptySupplies(), ...filled } : filled
}

/** True when a plain object holds a number for each of the oldest supplies, so it's a pile of resources or supplies. */
const isPile = (data: SaveData): boolean => {
  return OLDEST_SUPPLY_KINDS.every((kind) => typeof data[kind] === 'number')
}
