/**
 * Small sums and words for the scouting party picker (ScoutingPicker.tsx), kept apart from the
 * screen so they're easy to test: where each supply slider starts, what the party takes, and how
 * the chance and a hero's busy mark read. The rules (src/quests/expeditions/scouting/) decide how
 * much is "enough" and what the chance is; these only shape what the screen shows and sends.
 */
import type { ResourceKind } from '../../map/resources'

/** Amounts by resource, like { arrows: 10, food: 4 }. A kind that's missing counts as 0. */
type Amounts = Partial<Record<ResourceKind, number>>

/** Where a slider starts: "enough" for the trip, or all the kingdom holds if that's less (only whole amounts). */
export const supplySliderStart = (enough: number, held: number): number => {
  return Math.min(enough, Math.floor(held))
}

/**
 * What the party takes: for each kind someone in it can use, what the player set on its slider,
 * or where the slider starts if they haven't moved it, never more than the kingdom holds.
 * Kinds nobody can use are left out (a slider set before the party changed doesn't count).
 */
export const suppliesToSend = (usable: readonly ResourceKind[], enough: Amounts, held: Amounts, chosen: Amounts): Amounts => {
  const sent: Amounts = {}
  for (const kind of usable) {
    const most = Math.floor(held[kind] ?? 0)
    const wanted = chosen[kind] ?? supplySliderStart(enough[kind] ?? 0, most)
    sent[kind] = Math.min(wanted, most)
  }
  return sent
}

/** A chance from 0 to 1 as a whole percent, like "62%". */
export const chancePercent = (chance: number): string => {
  return `${Math.round(chance * 100)}%`
}

/**
 * The mark beside a hero who can't go anywhere because of a scouting party: "Scouting" while
 * they're away on one, "Worn out" while they rest after one that failed, or null when neither.
 */
export const scoutingMarkWords = ({ away, busy }: { away: boolean; busy: boolean }): string | null => {
  if (away) return 'Scouting'
  return busy ? 'Worn out' : null
}
