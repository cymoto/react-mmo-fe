/**
 * What the expedition screens read from the rules, in one place.
 *
 * The board's cards come from `expeditionsOnOffer(state)` in src/quests/expeditions/expeditionBoard.ts.
 * A trip under way is the quest under way (`state.activeQuest`) with an `expedition` part (the run,
 * see src/quests/expeditions/expeditionTypes.ts), and how it went is the usual quest result with an
 * `expeditionHaul` part: what came home, or null when the trip failed (left out after a quest).
 * The small types here say which fields the screens show, so if the rules ever rename one, only
 * this file changes (and TypeScript points at it).
 */
import type { ResourceKind } from '../../map/resources'
import type { ActiveQuest, QuestResult } from '../../quests/questRun'
import { expeditionHaulSoFar } from '../../quests/expeditions/expeditionSites'
import type { ExpeditionRisk } from '../../quests/expeditions/expeditionTypes'

/** One trip on the Expeditions board (there's one for each resource), as expeditionsOnOffer gives it. */
export type { ExpeditionCard } from '../../quests/expeditions/expeditionTypes'

/** The parts of a trip under way the quest screen shows. */
export interface ExpeditionUnderWay {
  resource: ResourceKind
  risk: ExpeditionRisk
  /** The haul so far: events, sneaking and won fights raise or lower it. */
  haul: number
  /** Who the party is fighting at this stop, like "the fire drakes", or null when there's no fight. */
  foe: string | null
}

/** What an expedition brought home (into the kingdom's store, like a convoy's load): the resource and how much. */
export type ExpeditionHomecoming = NonNullable<QuestResult['expeditionHaul']>

/** The quest under way's expedition part, or undefined when it's a quest rather than an expedition. */
export const expeditionOf = (quest: ActiveQuest): ExpeditionUnderWay | undefined => {
  const run = quest.expedition
  if (!run) return undefined
  return { resource: run.resource, risk: run.risk, haul: expeditionHaulSoFar(run), foe: run.fight?.foe ?? null }
}

/** What the last trip brought home if it was an expedition that came home, or null (a quest, or a failed trip). */
export const expeditionHomecomingOf = (result: QuestResult): ExpeditionHomecoming | null => {
  return result.expeditionHaul ?? null
}

/** True when the last trip was an expedition that failed: the rules write its haul as null (a quest leaves it out). */
export const isFailedExpedition = (result: QuestResult): boolean => {
  return result.expeditionHaul === null
}
