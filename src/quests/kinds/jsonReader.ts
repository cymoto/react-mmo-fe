/**
 * A small helper for reading a JSON data file that a person wrote by hand.
 *
 * Loaded JSON could hold anything: a number written as words, a missing field, a typo
 * in a field's name. A JsonReader reads one file. Each of its methods reads one field,
 * gives back a safe value (a 0, an empty text, an empty list) when the field is wrong,
 * and writes down one plain line saying what's wrong and where, like
 *   bossQuests.json, quest 2 ("the buried crown of {place}"): "stops" needs a whole number of 1 or more, not "four".
 *
 * A field it doesn't know gets a guess at the one meant and every field allowed there, like
 *   bossQuests.json, quest 1 ("the bell"): unknown field "villian" (did you mean "villain"?); allowed: name, villain, place, ....
 *
 * "Where" is a list of places inside the file, from the outside in, like
 * ['quest 2 ("the buried crown of {place}")', 'reward']. An empty list is the top of the file.
 */

import { hintFor } from '../../contentCheck/wordHints'
import { blanksIn } from '../story/fillBlanks'

/** The fields of a JSON object, like { "min": 3, "max": 5 }. */
export type Fields = Record<string, unknown>

/** The places inside the file, outside in. [] is the top of the file. */
export type Where = readonly string[]

/** What a number field must be. Leave a part out for no limit. */
export interface NumberRule {
  /** True for whole numbers only (no 0.5). */
  whole?: boolean
  /** The smallest it may be. */
  atLeast?: number
  /** The biggest it may be. */
  atMost?: number
}

/** Fields every data file may have at the top: "$schema" (for the editor's autocomplete) and "_about" (a note for people). */
const NOTE_FIELDS = ['$schema', '_about']

/** "a whole number of 1 or more", "a number from 0 to 1" and so on: what a NumberRule asks for, in words. */
const describeNumber = (rule: NumberRule): string => {
  const what = rule.whole ? 'a whole number' : 'a number'
  if (rule.atLeast !== undefined && rule.atMost !== undefined) return `${what} from ${rule.atLeast} to ${rule.atMost}`
  if (rule.atLeast !== undefined) return `${what} of ${rule.atLeast} or more`
  if (rule.atMost !== undefined) return `${what} of ${rule.atMost} or less`
  return what
}

/** True when the value is a plain JSON object (not a list, not null). */
export const isFields = (value: unknown): value is Fields => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads the fields of one data file, writing down every mistake it finds. */
export class JsonReader {
  /** Every mistake found so far, one plain line each. */
  readonly problems: string[] = []

  /** The file's name as the messages show it, like "bossQuests.json". */
  private readonly file: string

  constructor(file: string) {
    this.file = file
  }

  /** Writes down one mistake at a place in the file. */
  note(where: Where, problem: string): void {
    const place = where.length > 0 ? `, ${where.join(', ')}` : ''
    this.problems.push(`${this.file}${place}: ${problem}`)
  }

  /** The value as an object's fields; {} (and a mistake written down) when it isn't an object. */
  object(value: unknown, where: Where, what = 'needs to be an object { ... }'): Fields {
    if (isFields(value)) return value
    this.note(where, what)
    return {}
  }

  /** The field's object; {} (and a mistake) when it's missing or isn't one. */
  objectField(fields: Fields, key: string, where: Where): Fields {
    if (isFields(fields[key])) return fields[key]
    this.note(where, fields[key] === undefined ? `"${key}" is missing.` : `"${key}" needs to be an object { ... }.`)
    return {}
  }

  /** A number field that must be there. A wrong or missing one is written down, and 0 comes back. */
  number(fields: Fields, key: string, where: Where, rule: NumberRule = {}): number {
    if (fields[key] === undefined) {
      this.note(where, `"${key}" is missing (it needs ${describeNumber(rule)}).`)
      return 0
    }
    return this.checkedNumber(fields, key, where, rule) ?? 0
  }

  /** A number field that may be left out: undefined when it is. A wrong one is written down. */
  optionalNumber(fields: Fields, key: string, where: Where, rule: NumberRule = {}): number | undefined {
    if (fields[key] === undefined) return undefined
    return this.checkedNumber(fields, key, where, rule)
  }

  /** A text field that must be there and not be empty. A wrong one is written down, and '' comes back. */
  text(fields: Fields, key: string, where: Where): string {
    const value = fields[key]
    if (typeof value !== 'string') {
      this.note(where, value === undefined ? `"${key}" is missing (it needs some text).` : `"${key}" needs to be text in "quotes", not ${JSON.stringify(value)}.`)
      return ''
    }
    if (value.trim() === '') this.note(where, `"${key}" is empty.`)
    return value
  }

  /** A text field that may be left out: undefined when it is. A wrong or empty one is written down. */
  optionalText(fields: Fields, key: string, where: Where): string | undefined {
    return fields[key] === undefined ? undefined : this.text(fields, key, where)
  }

  /** A list field that must be there; [] (and a mistake) when it's missing or isn't a list. */
  list(fields: Fields, key: string, where: Where): unknown[] {
    const value = fields[key]
    if (Array.isArray(value)) return value
    this.note(where, value === undefined ? `"${key}" is missing (it needs a list [ ... ]).` : `"${key}" needs to be a list [ ... ].`)
    return []
  }

  /** Writes down every field that isn't on the allowed list (often a typo, like "villian"). "$schema" and "_about" are always allowed. */
  onlyFields(fields: Fields, allowed: readonly string[], where: Where): void {
    for (const key of Object.keys(fields)) {
      if (!allowed.includes(key) && !NOTE_FIELDS.includes(key)) this.note(where, `unknown field "${key}"${hintFor(key, allowed)}.`)
    }
  }

  /**
   * Writes down every {blank} in a text field that the game can't fill there, like {town} in a
   * quest's name where only {place} works: 'unknown blank {town} in "name"; allowed: {place}.'
   */
  onlyBlanks(text: string, allowed: readonly string[], where: Where, key = 'name'): void {
    const braced = allowed.map((blank) => `{${blank}}`)
    for (const blank of blanksIn(text)) {
      if (!allowed.includes(blank)) this.note(where, `unknown blank {${blank}} in "${key}"${hintFor(`{${blank}}`, braced)}.`)
    }
  }

  /** The number if it's a number that keeps the rule; otherwise undefined, and the mistake is written down. */
  private checkedNumber(fields: Fields, key: string, where: Where, rule: NumberRule): number | undefined {
    const value = fields[key]
    if (typeof value === 'number' && keepsRule(value, rule)) return value
    this.note(where, `"${key}" needs ${describeNumber(rule)}, not ${JSON.stringify(value)}.`)
    return undefined
  }
}

/** True when the number is whole (if it must be) and inside the rule's limits. */
const keepsRule = (value: number, rule: NumberRule): boolean => {
  if (!Number.isFinite(value)) return false
  if (rule.whole && !Number.isInteger(value)) return false
  if (rule.atLeast !== undefined && value < rule.atLeast) return false
  return rule.atMost === undefined || value <= rule.atMost
}
