/**
 * How a stat change feels, for the lines the player sees after a choice:
 * "Mira feels stronger" for +STR, "Mira feels slower" for -AGI.
 */
import type { StatName } from '../../../heroes/stats'

export const STAT_FEELINGS: Record<StatName, { up: string; down: string }> = {
  strength: { up: 'stronger', down: 'weaker' },
  toughness: { up: 'tougher', down: 'more fragile' },
  agility: { up: 'quicker', down: 'slower' },
  faith: { up: 'more devout', down: 'less devout' },
  intelligence: { up: 'sharper', down: 'duller' },
  wisdom: { up: 'wiser', down: 'less wise' },
}

/** "stronger" for a rise, "weaker" for a drop. */
export const feelingFor = (stat: StatName, amount: number): string => {
  return amount >= 0 ? STAT_FEELINGS[stat].up : STAT_FEELINGS[stat].down
}
