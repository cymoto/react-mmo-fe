/**
 * The "now, and with one more" line on a village's Garrison and Stable cards,
 * so you can see what buying one would change before you pay for it:
 * - Garrison: the raid chance on the village and on each convoy.
 * - Stable: how long a convoy takes to reach the kingdom.
 * Buildings that make things (mines, shops) already say what they make, so they get none.
 */
import { tripSeconds } from '../../map/convoys'
import { roadRaidChance, villageRaidChance } from '../../map/raids'
import type { BuildingKind } from '../../map/resources'
import { withOneMore, type Village } from '../../map/villages'
import { formatDuration } from '../formatDuration'
import { formatPercent } from '../wording'

/** The line for this building's card, or null for a building that makes things. */
export function buildingPreview(village: Village, kind: BuildingKind): string | null {
  if (kind === 'garrison') return garrisonPreview(village)
  if (kind === 'stable') return stablePreview(village)
  return null
}

/** Like "Raid chance now: 10% on the village, 10% per convoy. With one more: 8% and 8%." */
function garrisonPreview(village: Village): string {
  const next = withOneMore(village, 'garrison')
  return (
    `Raid chance now: ${formatPercent(villageRaidChance(village))} on the village, ${formatPercent(roadRaidChance(village))} per convoy. ` +
    `With one more: ${formatPercent(villageRaidChance(next))} and ${formatPercent(roadRaidChance(next))}.`
  )
}

/** Like "Convoy trip now: 1 hour 30 minutes. With one more: 1 hour 21 minutes." (or that it's already as fast as it gets). */
function stablePreview(village: Village): string {
  const now = tripSeconds(village)
  const next = tripSeconds(withOneMore(village, 'stable'))
  const after = next < now ? `With one more: ${formatDuration(next)}.` : 'That’s as fast as convoys go.'
  return `Convoy trip now: ${formatDuration(now)}. ${after}`
}
