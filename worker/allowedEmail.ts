// Who may sign in: only one Google account.
//
// Google's Testing mode doesn't stop other accounts from a plain email sign-in, so the Worker checks
// the email itself. The allowed email isn't written out in the code: wrangler.jsonc holds its SHA-256
// hash (ALLOWED_EMAIL_SHA256). SHA-256 turns any text into a fixed 64-character "fingerprint", and the
// same text always gives the same fingerprint, so a match means it's the same email.
// If the setting is missing, nobody gets in.

import { sha256 } from './helpers'

/** True when this email (from Google's sign-in token or a saved session) is the one allowed account. */
export async function isAllowedEmail(email: unknown, allowedEmailSha256: string | undefined): Promise<boolean> {
  if (typeof email !== 'string' || !allowedEmailSha256) return false
  // Gmail ignores letter case, so we do too.
  return (await sha256(email.trim().toLowerCase())) === allowedEmailSha256.toLowerCase()
}
