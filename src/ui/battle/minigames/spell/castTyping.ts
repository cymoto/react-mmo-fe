/**
 * The typing half of the casting game (see CastCard.tsx): the player types
 * the incantation's words, letter by letter. These plain functions track how
 * far they've got; the card measures the time.
 *
 * Only letters count: spaces between the words (and anything else) are
 * skipped, and capitals are the same as small letters. The first wrong
 * letter stops the typing for good, and the spell fizzles.
 */

/** How far the typing has got: how many letters are right so far, and whether a wrong one was typed. */
export interface TypingProgress {
  typed: number
  mistyped: boolean
}

/** Nothing typed yet. */
export const START_TYPING: TypingProgress = { typed: 0, mistyped: false }

/** One letter of a word on the card: already typed, the next to type, or still waiting. */
export interface LetterView {
  letter: string
  state: 'typed' | 'next' | 'waiting'
}

/** The letters to type, run together in small letters: ["Ignis", "nox"] becomes "ignisnox". */
export const lettersToType = (words: readonly string[]): string => {
  return words.join('').toLowerCase()
}

/** True once every letter has been typed. */
export const isTypingDone = (target: string, progress: TypingProgress): boolean => {
  return progress.typed >= target.length
}

/**
 * The progress after the player types `text` (one or more new characters).
 * Once it's done or a letter was wrong, nothing more changes it.
 */
export const typeText = (target: string, progress: TypingProgress, text: string): TypingProgress => {
  let next = progress
  for (const character of text.toLowerCase()) {
    if (next.mistyped || isTypingDone(target, next)) return next
    // /[a-z]/ is a "regular expression" that matches one small letter; anything else is skipped.
    if (!/[a-z]/.test(character)) continue
    next = character === target[next.typed] ? { typed: next.typed + 1, mistyped: false } : { ...next, mistyped: true }
  }
  return next
}

/** Each word's letters, marked typed, next or waiting, for drawing the words on the card. */
export const wordLetters = (words: readonly string[], typed: number): LetterView[][] => {
  let index = 0
  return words.map((word) =>
    [...word].map((letter) => {
      const state = index < typed ? 'typed' : index === typed ? 'next' : 'waiting'
      index++
      return { letter, state }
    }),
  )
}
