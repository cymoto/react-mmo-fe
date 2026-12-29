/**
 * Small text helpers for the Admin tab (AdminScreen.tsx), kept apart from the screen so they're easy to test.
 */
import { MAX_GIFT_DIGITS } from '../../config/gifts'

/** A moment (milliseconds since 1970) as a date and time in the admin's own time zone, or "never" for none. */
export const formatWhen = (ms: number | null): string => {
  return ms === null ? 'never' : new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

/**
 * The amount typed in a Give money box as the text the Worker takes (a whole number above 0, at most
 * MAX_GIFT_DIGITS digits), or null if it isn't one. Spaces and commas are dropped, so "1,000" works.
 */
export const giftCountFrom = (typed: string): string | null => {
  const digits = typed.replace(/[\s,]/g, '')
  return new RegExp(`^[1-9][0-9]{0,${MAX_GIFT_DIGITS - 1}}$`).test(digits) ? digits : null
}

/** The question the Remove button asks first, naming the account. */
export const removeQuestion = (email: string): string => {
  return `Remove ${email}? This deletes their account, sessions and save, and stops them signing in. It can't be undone.`
}
