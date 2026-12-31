/**
 * What the expedition screens read from the rules, in one place.
 *
 * The board's cards come from `expeditionsOnOffer(state)` in src/quests/expeditions/expeditionBoard.ts.
 * A trip under way is the quest under way (`state.activeQuest`) with an `expedition` part, and how
 * it went is the usual quest result with an `expedition` part. These small types say which of
 * their fields the screens use, so if the rules ever rename one, only this file changes.
 */
import type { ResourceKind } from '../../map/resources'
import type { ActiveQuest, QuestResult } from '../../quests/questRun'

/** One trip on the Expeditions board: there's one for each resource. */
export interface ExpeditionCard {
  /** What the trip brings back. Starting it rolls a new card for this resource. */
  resource: ResourceKind
  /** How risky it is: low, medium or high (it multiplies the haul and the enemies' challenge rating). */
  risk: string
  /** How much of the resource comes home if the trip goes to plan. */
  haul: number
  /** How many stops (story events) the trip has. */
  stops: number
  /** The trip's name, like "a copper seam in the hills". */
  title: string
}

/** The parts of a trip under way the quest screen shows. */
export interface ExpeditionUnderWay {
  resource: ResourceKind
  risk: string
  /** The haul so far: events and won fights raise or lower it. */
  haul: number
}

/** What an expedition brought home (into the kingdom's store, like a convoy's load). */
export interface ExpeditionHomecoming {
  resource: ResourceKind
  haul: number
}

/** The quest under way's expedition part, or undefined when it's a quest rather than an expedition. */
export const expeditionOf = (quest: ActiveQuest): ExpeditionUnderWay | undefined => {
  return (quest as { expedition?: ExpeditionUnderWay }).expedition
}

/** What the last trip brought home if it was an expedition, or null for a quest (or an old result without it). */
export const expeditionHomecomingOf = (result: QuestResult): ExpeditionHomecoming | null => {
  return (result as { expedition?: ExpeditionHomecoming | null }).expedition ?? null
}
