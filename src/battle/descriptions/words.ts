/**
 * Small wording helpers shared by the battle's descriptions (the unit info panel,
 * the Info tab's ability and spell lines, and the unique heroes' talent text).
 */

/** A share of 1 as a whole percent for screens: 0.5 -> "50%". */
export const percentText = (share: number): string => {
  return `${Math.round(share * 100)}%`
}

/** How many turns something lasts or has left: "1 turn" or "3 turns". */
export const turnsText = (turns: number): string => {
  return turns === 1 ? '1 turn' : `${turns} turns`
}

/** A word for a count: "thrall" for 1, "thralls" for any other count. (Only for words that just add an "s".) */
export const plural = (word: string, count: number): string => {
  return count === 1 ? word : `${word}s`
}
