/**
 * Names for the other kingdoms that send the player mail, made up from a
 * start and an end (like "Val" + "dor") with the seeded dice. The name parts
 * are in src/config/mail.ts.
 */
import { KINGDOM_NAME_ENDS, KINGDOM_NAME_STARTS } from '../config/mail'
import type { SeededDice } from '../core/random'

/** One kingdom name, like "Valdor" or "Morheim". */
export const rollKingdomName = (dice: SeededDice): string => {
  return dice.pickFrom(KINGDOM_NAME_STARTS) + dice.pickFrom(KINGDOM_NAME_ENDS)
}
