/**
 * Story events name stats with three-letter codes, the way Quest does.
 * Quest had four stats (STR, DEF, AGI, FAI). This game has seven, so the other
 * three get codes too, and DEF (Quest's defense) means Toughness here.
 */
import type { StatName } from '../stats'

export const STAT_CODES: Record<string, StatName> = {
  STR: 'strength',
  DEF: 'toughness',
  AGI: 'agility',
  FAI: 'faith',
  INT: 'intelligence',
  WIS: 'wisdom',
  CHA: 'charisma',
}

/** The stat a code stands for, like "faith" for "FAI", or undefined for an unknown code. */
export function statForCode(code: unknown): StatName | undefined {
  return typeof code === 'string' ? STAT_CODES[code] : undefined
}
