/**
 * Encyclopedia entries for the village buildings: what each one makes (or does) and what it
 * costs. Every number comes from src/config/buildings.ts, src/config/map.ts and
 * src/config/garrison.ts, so the Info tab changes with them. The rules are in src/map/.
 */
import { BUILDINGS } from '../config/buildings'
import { GARRISON_LEVEL_FIRST_PRICE, GARRISON_LEVEL_PRICE_GROWTH, GARRISON_LEVEL_RAID_KEEP, GARRISON_MAX_LEVEL, TROOP_CAP_BASE, TROOP_CAP_PER_LEVEL } from '../config/garrison'
import {
  COMMUNITY_CENTER_FESTIVAL_BOOST,
  CONVOY_MIN_TRIP_SECONDS,
  HOSPITAL_SICKNESS_CUT,
  MOOD_BUILDINGS_COUNTED,
  STABLE_TRIP_KEEP,
} from '../config/map'
import { BUILDING_KINDS, RESOURCE_LABELS, type BuildingKind, type BuildingInfo } from '../map/resources'
import { formatMoney } from '../economy/money'
import type { InfoEntry } from './infoEntry'

/** The line under the section's heading. */
export const BUILDINGS_INTRO =
  'Built in an open village from the Map. What a village makes piles up there and rides its convoys to the kingdom. Each building of a kind costs more than the last one in that village.'

/** The id of a building's entry, like "building-farm". */
export const buildingEntryId = (kind: BuildingKind): string => {
  return `building-${kind}`
}

/** Every kind of building, in the order the village panel lists them. */
export const buildingEntries = (): InfoEntry[] => {
  return BUILDING_KINDS.map(buildingEntry)
}

/** One kind of building: what it does, then its price. */
export const buildingEntry = (kind: BuildingKind): InfoEntry => {
  const info: BuildingInfo = BUILDINGS[kind]
  return { id: buildingEntryId(kind), name: info.name, facts: [...DOES[kind](info), priceLine(info, kind)] }
}

/** A share as a whole percent, like "5%" for 0.05. */
const percent = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** "First one 5 silver, then 15% more for each one already in the village" (only one garrison: it levels up instead). */
const priceLine = (info: BuildingInfo, kind: BuildingKind): string => {
  const first = `Price: ${formatMoney(info.firstCost)}`
  if (kind === 'garrison') return `${first}, one per village`
  const growth = info.priceGrowth === 2 ? 'twice the last' : `${percent(info.priceGrowth - 1)} more`
  return `${first} for the first in a village, then ${growth} for each one after`
}

/** "Makes 0.1 food a second". */
const makesLine = (info: BuildingInfo): string[] => {
  return info.makes ? [`Makes ${info.perSecond} ${RESOURCE_LABELS[info.makes].toLowerCase()} a second`] : []
}

/** What food and medicine are for (see scoutingParties.ts and aidQuests.json). */
const suppliesLine = (what: string): string => {
  return `${what} goes with scouting parties, and aid quests carry it to a kingdom in need`
}

/** What each kind does, as lines (the makers just say what they make). */
const DOES: Record<BuildingKind, (info: BuildingInfo) => string[]> = {
  copperMine: makesLine,
  alchemist: makesLine,
  fletcher: makesLine,
  mageOutpost: makesLine,
  temple: makesLine,
  farm: (info) => [...makesLine(info), suppliesLine('Food')],
  apothecary: (info) => [...makesLine(info), suppliesLine('Medicine')],
  garrison: () => [
    `Hires troops that guard the village and ride with its convoys. Room for ${TROOP_CAP_BASE} troops at level 1, ${TROOP_CAP_PER_LEVEL} more each level, up to level ${GARRISON_MAX_LEVEL}`,
    `Each level keeps only ${percent(GARRISON_LEVEL_RAID_KEEP)} of the chance of raids on the village and its road`,
    `Level 2 costs ${formatMoney(GARRISON_LEVEL_FIRST_PRICE)}, and each level after ${GARRISON_LEVEL_PRICE_GROWTH} times the last`,
  ],
  stable: () => [`Each one makes the village’s convoys ${percent(1 - STABLE_TRIP_KEEP)} faster, never under ${CONVOY_MIN_TRIP_SECONDS / 60} minutes on the road`],
  hospital: () => [`Each one makes a sickness in the village ${percent(HOSPITAL_SICKNESS_CUT)} less likely (up to ${MOOD_BUILDINGS_COUNTED} count)`],
  communityCenter: () => [`Each one makes a festival in the village ${percent(COMMUNITY_CENTER_FESTIVAL_BOOST)} more likely (up to ${MOOD_BUILDINGS_COUNTED} count)`],
}
