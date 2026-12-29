/**
 * The words for the "While you were away" box on the Home screen: one plain
 * line for each kind of thing that happened on the map while the game was closed.
 */
import type { AwayEarnings } from '../../core/gameState'
import { countOf } from '../shared/text/wording'

/** Like "3 convoys arrived." or "Your villages beat off 1 raid." Kinds that didn't happen are left out. */
export const awayEventLines = (earnings: AwayEarnings): string[] => {
  const lines: string[] = []
  if (earnings.convoys > 0) lines.push(`${countOf(earnings.convoys, 'convoy')} arrived.`)
  if (earnings.robbed > 0) lines.push(`${countOf(earnings.robbed, 'convoy was', 'convoys were')} robbed on the road.`)
  if (earnings.raidsBeaten > 0) lines.push(`Your villages beat off ${countOf(earnings.raidsBeaten, 'raid')}.`)
  if (earnings.raidsLost > 0) lines.push(`Raiders emptied a village's store ${countOf(earnings.raidsLost, 'time')}.`)
  return lines
}

/**
 * True when the box has something to say: supplies the convoys brought, or
 * something that happened on the map. Copper earned while away isn't shown
 * (it's simply added to your money), so a time away with only copper shows no box.
 */
export const hasAwayNews = (earnings: AwayEarnings): boolean => {
  const broughtSupplies = Object.values(earnings.supplies).some((amount) => amount > 0)
  return broughtSupplies || awayEventLines(earnings).length > 0
}
