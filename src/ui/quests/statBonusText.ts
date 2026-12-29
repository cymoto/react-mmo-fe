/**
 * The stat changes a quest's events gave an adventurer, as short text for the
 * party list on a quest stop.
 */
import { STAT_INFO, STAT_NAMES, type Stats } from '../../heroes/stats'

/** Like "+2 STR, -1 FAI" (in the usual stat order), or "" when there are no changes. */
export const statBonusText = (bonus: Partial<Stats>): string => {
  return STAT_NAMES.filter((name) => bonus[name])
    .map((name) => `${signed(bonus[name]!)} ${STAT_INFO[name].short}`)
    .join(', ')
}

/** "+2" for a rise, "-1" for a drop (a minus sign comes with the number by itself). */
const signed = (change: number): string => {
  return `${change > 0 ? '+' : ''}${change}`
}
