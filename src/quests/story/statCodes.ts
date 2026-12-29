/**
 * Story events name stats with three-letter codes, the way Quest does.
 * Quest had four stats (STR, DEF, AGI, FAI). This game has six, so the other
 * two get codes too, and DEF (Quest's defense) means Toughness here.
 *
 * A code after "best_" names whoever in the party is best at that stat:
 * "best_FAI" as an effect's target (see targets.ts), or {best_FAI} as a blank
 * in the story text (see party.ts).
 */
import type { StatName } from '../../heroes/stats'

export const STAT_CODES: Record<string, StatName> = {
  STR: 'strength',
  DEF: 'toughness',
  AGI: 'agility',
  FAI: 'faith',
  INT: 'intelligence',
  WIS: 'wisdom',
}

/** The stat a code stands for, like "faith" for "FAI", or undefined for an unknown code. */
export const statForCode = (code: unknown): StatName | undefined => {
  return typeof code === 'string' ? STAT_CODES[code] : undefined
}

/** What comes before a stat code to name whoever is best at it. */
const BEST_PREFIX = 'best_'

/** The "best at this stat" name for a code: "best_STR" for "STR". */
export const bestNameFor = (code: string): string => {
  return `${BEST_PREFIX}${code}`
}

/** The code in a best_ name, like "FAI" for "best_FAI", or undefined for any other name. */
export const codeInBestName = (name: string): string | undefined => {
  return name.startsWith(BEST_PREFIX) ? name.slice(BEST_PREFIX.length) : undefined
}
