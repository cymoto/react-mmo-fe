/**
 * JSON that can hold BigInts.
 *
 * The player's money is a BigInt (see economy/money.ts), but JSON has no
 * BigInts: JSON.stringify throws on one. So a save writes each BigInt as a
 * small tagged object, { "$bigint": "123" } (the digits as text, so no size
 * limit), and reading the save turns each tag back into the BigInt.
 *
 * JSON.stringify and JSON.parse both take an optional helper function that
 * sees every value on the way: a "replacer" when writing, a "reviver" when
 * reading. These two are those helpers.
 */

/** The key that marks a tagged BigInt. */
const BIGINT_TAG = '$bigint'

/** Whole numbers only, with an optional minus sign. */
const WHOLE_NUMBER = /^-?\d+$/

/** JSON.stringify, writing every BigInt as { "$bigint": "digits" }. */
export const stringifyWithBigInts = (value: unknown): string => {
  return JSON.stringify(value, (_key, each: unknown) => (typeof each === 'bigint' ? { [BIGINT_TAG]: each.toString() } : each))
}

/** JSON.parse, reading every { "$bigint": "digits" } back as a BigInt. Throws on text that isn't JSON, like JSON.parse. */
export const parseWithBigInts = (text: string): unknown => {
  return JSON.parse(text, (_key, each: unknown) => (isBigIntTag(each) ? BigInt(each[BIGINT_TAG]) : each))
}

/** True for an object that is only a BigInt tag holding whole-number digits. */
const isBigIntTag = (value: unknown): value is { [BIGINT_TAG]: string } => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(value)
  const digits = (value as Record<string, unknown>)[BIGINT_TAG]
  return keys.length === 1 && typeof digits === 'string' && WHOLE_NUMBER.test(digits)
}
