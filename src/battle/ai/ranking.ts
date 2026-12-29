/**
 * Small tools for "which one is best?": comparing numbers and lists of
 * numbers, and chaining tie-breakers. The rest of the AI scores tiles and
 * adventurers with these, so every file breaks ties the same way.
 *
 * All of them follow the usual sorting rule (like Java's Comparator): a
 * negative result means `a` comes first, a positive result means `b` comes
 * first, and 0 means a tie.
 */

/** A way to sort things, like Java's Comparator<T>. */
export type Ranking<T> = (a: T, b: T) => number

/**
 * Compares two numbers for sorting, smaller first. Unlike `a - b`, it also
 * works when both are Infinity (Infinity - Infinity is NaN, which breaks sorting).
 */
export const compareNumbers = (a: number, b: number): number => {
  if (a === b) return 0
  return a < b ? -1 : 1
}

/**
 * Compares two lists of numbers position by position: the first number
 * that differs decides, like sorting words letter by letter. So [0, 5]
 * comes before [1, 0]: the first number matters most, the next one only
 * breaks a tie.
 */
export const compareScoreLists = (a: number[], b: number[]): number => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

/**
 * Chains rankings into one: use the first, and only on a tie the next one,
 * and so on. Like Java's `comparator.thenComparing(...)`.
 */
export const inOrder = <T>(rankings: Ranking<T>[]): Ranking<T> => {
  return (a, b) => {
    for (const ranking of rankings) {
      const result = ranking(a, b)
      if (result !== 0) return result
    }
    return 0
  }
}
