/**
 * The "now, and with one more" line on a village's Stable card, so you can
 * see what buying one would change before you pay for it: how long a convoy
 * takes to reach the kingdom.
 * Buildings that make things (mines, shops) already say what they make, so they get none.
 * A village has only one garrison, so its card gets none either: once built,
 * its own panel shows the raid chances (see GarrisonPanel.tsx).
 */
import { tripSeconds } from '../../../map/convoys/convoys'
import type { BuildingKind } from '../../../map/resources'
import { withOneMore, type Village } from '../../../map/villages'
import { formatDuration } from '../../shared/text/formatDuration'

/** The line for this building's card: only a stable has one. */
export const buildingPreview = (village: Village, kind: BuildingKind): string | null => {
  return kind === 'stable' ? stablePreview(village) : null
}

/** Like "Convoy trip now: 1 hour 30 minutes. With one more: 1 hour 21 minutes." (or that it's already as fast as it gets). */
const stablePreview = (village: Village): string => {
  const now = tripSeconds(village)
  const next = tripSeconds(withOneMore(village, 'stable'))
  const after = next < now ? `With one more: ${formatDuration(next)}.` : 'That’s as fast as convoys go.'
  return `Convoy trip now: ${formatDuration(now)}. ${after}`
}
