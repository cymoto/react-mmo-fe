/** Small wording helpers for the naval log and screen. */

/** "1 rifleman", "3 riflemen": the number and the word, in the singular only for exactly one. */
export const countOf = (count: number, one: string, many: string): string => {
  return `${count} ${count === 1 ? one : many}`
}

/** "2 riflemen", "1 rifleman". */
export const riflemenCount = (count: number): string => {
  return countOf(count, 'rifleman', 'riflemen')
}
