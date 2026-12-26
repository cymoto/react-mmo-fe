/**
 * What a building that makes nothing (a garrison or a stable) does instead,
 * in words for its card on the village panel. The numbers come from
 * src/config/map.ts, so the words always match the rules.
 */
import { CONVOY_MIN_TRIP_SECONDS, STABLE_TRIP_KEEP } from '../../../config/map'
import type { BuildingKind } from '../../../map/resources'

/** How much a share (like STABLE_TRIP_KEEP = 0.9, "keeps 90%") takes away, as a whole percent: 0.9 -> 10. */
export function percentCut(keep: number): number {
  return Math.round((1 - keep) * 100)
}

/** The line for each building that makes nothing. Buildings that make something say what they make instead. */
const HELP_TEXT: Partial<Record<BuildingKind, string>> = {
  garrison: 'Hires troops to guard the village and ride with its convoys, and makes raids less likely. One per village',
  stable: `Each one makes this village's convoys ${percentCut(STABLE_TRIP_KEEP)}% faster (never under ${CONVOY_MIN_TRIP_SECONDS / 60} minutes)`,
}

/** What this building does, for one that makes nothing, or undefined for one that makes something. */
export function buildingHelpText(kind: BuildingKind): string | undefined {
  return HELP_TEXT[kind]
}
