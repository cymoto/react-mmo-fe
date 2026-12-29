// Who may sign in: the admin, and anyone the admin has put on the allow list.
//
// The admin is one Google account. Its email isn't written out in the code: wrangler.jsonc holds its
// SHA-256 hash (ALLOWED_EMAIL_SHA256). SHA-256 turns any text into a fixed 64-character "fingerprint",
// and the same text always gives the same fingerprint, so a match means it's the same email.
// If the setting is missing, there's no admin.
//
// Everyone else needs their email on the allow list: the allowed_emails table (migrations/0002_admin.sql),
// which the admin fills from the game's Admin tab (worker/admin.ts).
// Google's Testing mode doesn't stop other accounts from a plain email sign-in, so the Worker checks
// the email itself, at sign-in and on every request (see sessions.ts).

import type { Env } from './env'
import { sha256 } from './helpers'

/** The longest email address there can be (254 characters, by the email standard). */
const LONGEST_EMAIL = 254

/** True when this email (from Google's sign-in token or a saved session) is the admin's. */
export const isAdminEmail = async (email: unknown, adminEmailSha256: string | undefined): Promise<boolean> => {
  if (typeof email !== 'string' || !adminEmailSha256) return false
  return (await sha256(cleanEmail(email))) === adminEmailSha256.toLowerCase()
}

/** True when this email may sign in: it's the admin's, or it's on the allow list. */
export const maySignIn = async (env: Env, email: unknown): Promise<boolean> => {
  if (typeof email !== 'string') return false
  if (await isAdminEmail(email, env.ALLOWED_EMAIL_SHA256)) return true
  const row = await env.DB.prepare('SELECT 1 AS found FROM allowed_emails WHERE email = ?').bind(cleanEmail(email)).first()
  return row !== null
}

/** An email the way the allow list keeps it: lower case (Gmail ignores letter case, so we do too), no spaces around it. */
export const cleanEmail = (email: string): string => {
  return email.trim().toLowerCase()
}

/**
 * True for text shaped like an email: something@something.something, with no spaces, and not too long.
 * It doesn't prove the address works; Google's sign-in does that.
 */
export const looksLikeEmail = (email: string): boolean => {
  return email.length <= LONGEST_EMAIL && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}
