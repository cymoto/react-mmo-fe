/**
 * Hints for content mistakes: when a data file names something the game doesn't know (a typo
 * like "forbid" or "haul" where "heal" was meant), the message guesses the word that was meant
 * and lists every word that is allowed there, like
 *   unknown effect {"hael":5} (did you mean "heal"?); allowed: say, if, addTag, heal, ...
 *
 * Every content check uses these (the story files, the quest kind files, the unique heroes'
 * quest files), so all their messages read the same way.
 */

/** How far off a word may be (in letters) and still be guessed as a typo of a known one. */
const MOST_LETTERS_OFF = 2

/** The known word most like a misspelled one (at most MOST_LETTERS_OFF letters off, any case), or undefined. */
export const closestWord = (word: string, known: readonly string[]): string | undefined => {
  const ranked = known.map((candidate) => ({ candidate, distance: editDistance(word.toLowerCase(), candidate.toLowerCase()) })).sort((a, b) => a.distance - b.distance)
  return ranked[0] && ranked[0].distance <= MOST_LETTERS_OFF ? ranked[0].candidate : undefined
}

/** ' (did you mean "heal"?)' when a known word is close to this one, or '' when none is. */
export const didYouMean = (word: string, known: readonly string[]): string => {
  const guess = closestWord(word, known)
  return guess ? ` (did you mean "${guess}"?)` : ''
}

/** '; allowed: a, b, c': the words that may go in that place, for the end of a message. */
export const allowedList = (known: readonly string[]): string => {
  return `; allowed: ${known.join(', ')}`
}

/** A guess at the word meant, then the allowed list: ' (did you mean "heal"?); allowed: say, if, heal, ...'. */
export const hintFor = (word: string, known: readonly string[]): string => {
  return `${didYouMean(word, known)}${allowedList(known)}`
}

/**
 * How many letters must be added, taken out, swapped for others or swapped round to turn one
 * word into the other ("nmae" to "name" is 1: swap "m" and "a").
 */
export const editDistance = (a: string, b: string): number => {
  // costs[i][j] is the distance between the first i letters of a and the first j letters of b.
  const costs = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const swap = a[i - 1] === b[j - 1] ? 0 : 1
      costs[i][j] = Math.min(costs[i - 1][j] + 1, costs[i][j - 1] + 1, costs[i - 1][j - 1] + swap)
      const twoSwapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]
      if (twoSwapped) costs[i][j] = Math.min(costs[i][j], costs[i - 2][j - 2] + 1)
    }
  }
  return costs[a.length][b.length]
}
