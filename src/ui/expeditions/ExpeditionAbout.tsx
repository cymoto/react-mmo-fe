/**
 * The line at the top of each stop of an expedition under way (shown by quests/QuestStop.tsx):
 * what the trip is out for, how risky it is and the haul so far, like
 * "Expedition for [arrow] Arrows · Medium risk · Haul so far: 120 arrows".
 */
import { RESOURCE_LABELS } from '../../map/resources'
import { ResourceIcon } from '../map/ResourceIcon'
import type { ExpeditionUnderWay } from './expeditionView'
import { haulWords, riskWords } from './expeditionWords'

export const ExpeditionAbout = ({ expedition }: { expedition: ExpeditionUnderWay }) => {
  const { resource, risk, haul } = expedition
  return (
    <span data-testid="expedition-about">
      Expedition for <ResourceIcon kind={resource} /> <strong>{RESOURCE_LABELS[resource]}</strong> · {riskWords(risk)} · Haul so far:{' '}
      <strong data-testid="expedition-haul">{haulWords(resource, haul)}</strong>
    </span>
  )
}
