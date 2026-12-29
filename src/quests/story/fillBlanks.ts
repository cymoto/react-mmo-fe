/**
 * Blanks are words in curly brackets in the story text, like {place} or {cover}.
 * Filling them swaps each one for a word, so "Slip through the {cover}" becomes "Slip through the reeds".
 *
 * Blanks with no word given are left as they are, so they can be filled later.
 * For example a location's {cover} is filled when the stop is set up, and {voters}
 * (the party's names) is filled when a choice is made.
 */

/** Blank name to word, like { cover: 'reeds', place: 'Ashmoor' }. */
export type Words = Record<string, string>

/** The text with every blank that has a word filled in. */
export const fillBlanks = (text: string, words: Words): string => {
  // The regular expression /\{(\w+)\}/g finds every {name}. The function decides what replaces it.
  return text.replace(/\{(\w+)\}/g, (blank, name: string) => words[name] ?? blank)
}

/**
 * Fills the blanks in every piece of text inside a list or object, however deep
 * (narration lines, "say" effects, if/then/else lists). Gives back a new copy.
 */
export const fillBlanksDeep = <T>(value: T, words: Words): T => {
  if (typeof value === 'string') return fillBlanks(value, words) as T
  if (Array.isArray(value)) return value.map((item) => fillBlanksDeep(item, words)) as T
  if (typeof value === 'object' && value !== null) {
    const copy: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) copy[key] = fillBlanksDeep(item, words)
    return copy as T
  }
  return value
}

/** The names of the blanks in a text, like ['place', 'cover']. */
export const blanksIn = (text: string): string[] => {
  // matchAll gives every match. match[1] is the part inside the brackets.
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1])
}
