// The one-time state of a Google sign-in (see google.ts): a random token made when the sign-in
// starts, kept hashed in D1 (the oauth_states table) and as it is in a cookie on the browser.
// When Google sends the browser back, the state must match the cookie and be one we made,
// and it's used up then, so a sign-in can't be replayed or started by another site.

import { MILLISECONDS_PER_MINUTE } from '../src/core/timeUnits'
import type { Env } from './env'
import { readCookie, sha256, workerCookie } from './http'

const STATE_COOKIE = 'idle_oauth_state'
/** How long a started sign-in can take before its state stops working: 10 minutes. */
export const STATE_MS = 10 * MILLISECONDS_PER_MINUTE
/** Most unfinished sign-ins kept at once, so nobody can fill the table by starting sign-ins. */
const MAX_OPEN_SIGN_INS = 200

/** True when MAX_OPEN_SIGN_INS sign-ins are already started and not yet finished or expired. */
export const tooManyOpenSignIns = async (env: Env): Promise<boolean> => {
  const open = await env.DB.prepare('SELECT COUNT(*) AS n FROM oauth_states WHERE expires_at > ?').bind(Date.now()).first<{ n: number }>()
  return (open?.n ?? 0) >= MAX_OPEN_SIGN_INS
}

/** Clears out expired states and stores the hash of this new one, good for STATE_MS. */
export const rememberState = async (env: Env, state: string): Promise<void> => {
  const now = Date.now()
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at < ?').bind(now),
    env.DB.prepare('INSERT INTO oauth_states (state_hash, expires_at) VALUES (?, ?)').bind(await sha256(state), now + STATE_MS),
  ])
}

/** True once, for a state we made in the last 10 minutes. Each works only once. */
export const useState = async (env: Env, state: string): Promise<boolean> => {
  const { meta } = await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash = ? AND expires_at > ?')
    .bind(await sha256(state), Date.now())
    .run()
  return meta.changes === 1
}

/** The cookie that holds the sign-in's state, only sent back to /api/google (SameSite=Lax so it comes back from Google). */
export const stateCookie = (state: string, maxAgeSeconds: number): string => {
  return workerCookie(STATE_COOKIE, state, '/api/google', maxAgeSeconds)
}

/** The state this browser's cookie holds (empty or missing if it has none). */
export const readStateCookie = (request: Request): string | null => {
  return readCookie(request, STATE_COOKIE)
}
