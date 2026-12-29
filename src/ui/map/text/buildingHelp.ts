/**
 * What a building that makes nothing (a garrison, stable, hospital or community center) does instead,
 * in words for its card on the village panel. The numbers come from
 * src/config/map.ts, so the words always match the rules.
 */
import {
  COMMUNITY_CENTER_FESTIVAL_BOOST,
  CONVOY_MIN_TRIP_SECONDS,
  HOSPITAL_SICKNESS_CUT,
  MOOD_BUILDINGS_COUNTED,
  STABLE_TRIP_KEEP,
} from '../../../config/map'
import type { BuildingKind } from '../../../map/resources'

/** How much a share (like STABLE_TRIP_KEEP = 0.9, "keeps 90%") takes away, as a whole percent: 0.9 -> 10. */
export const percentCut = (keep: number): number => {
  return Math.round((1 - keep) * 100)
}

/** A share as a whole percent: 0.05 -> 5. */
const wholePercent = (share: number): number => {
  return Math.round(share * 100)
}

/** What this building does, for one that makes nothing, or undefined for one that makes something. */
export const buildingHelpText = (kind: BuildingKind): string | undefined => {
  return HELP_TEXT[kind]
}

/** The line for each building that makes nothing. Buildings that make something say what they make instead. */
const HELP_TEXT: Partial<Record<BuildingKind, string>> = {
  garrison: 'Hires troops to guard the village and ride with its convoys, and makes raids less likely. One per village',
  stable: `Each one makes this village's convoys ${percentCut(STABLE_TRIP_KEEP)}% faster (never under ${CONVOY_MIN_TRIP_SECONDS / 60} minutes)`,
  hospital: `Each one makes a sickness here ${wholePercent(HOSPITAL_SICKNESS_CUT)}% less likely (counts up to ${MOOD_BUILDINGS_COUNTED})`,
  communityCenter: `Each one makes a festival here ${wholePercent(COMMUNITY_CENTER_FESTIVAL_BOOST)}% more likely (counts up to ${MOOD_BUILDINGS_COUNTED})`,
}
