// Sessions: after a Google sign-in, the browser gets a cookie that says who the player is.

import { MILLISECONDS_PER_HOUR, MILLISECONDS_PER_SECOND } from '../src/core/timeUnits'
import { maySignIn } from './allowedEmail'
import type { Env } from './env'
import { readCookie, randomToken, sha256, workerCookie } from './http'

const SESSION_COOKIE = 'idle_session'
/** A sign-in lasts 90 days on a browser. */
const SESSION_MS = 90 * 24 * MILLISECONDS_PER_HOUR

/**
 * Remembers the player (or their new email) and starts a session. Returns the Set-Cookie header.
 * The three statements run as one batch: old sessions are cleared out, the player is added (or
 * their email updated), and the new session's token is stored hashed.
 */
export const startSession = async (env: Env, googleId: string, email: string): Promise<string> => {
  const token = randomToken()
  const now = Date.now()
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare(
      'INSERT INTO players (google_id, email, created_at) VALUES (?, ?, ?) ON CONFLICT (google_id) DO UPDATE SET email = excluded.email',
    ).bind(googleId, email, now),
    env.DB.prepare('INSERT INTO sessions (token_hash, google_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), googleId, now + SESSION_MS),
  ])
  return sessionCookie(token, SESSION_MS / MILLISECONDS_PER_SECOND)
}

/** Who is signed in on this browser, or null. */
export const currentPlayer = async (env: Env, request: Request): Promise<{ googleId: string; email: string } | null> => {
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return null
  const row = await env.DB.prepare(
    'SELECT players.google_id AS googleId, players.email AS email FROM sessions JOIN players ON players.google_id = sessions.google_id WHERE token_hash = ? AND expires_at > ?',
  )
    .bind(await sha256(token), Date.now())
    .first<{ googleId: string; email: string }>()
  // A session only counts while its email may still sign in, so taking an email off the allow list signs that player out.
  return row && (await maySignIn(env, row.email)) ? row : null
}

/** Signs this browser out: forgets the session and clears the cookie. Returns the Set-Cookie header. */
export const endSession = async (env: Env, request: Request): Promise<string> => {
  const token = readCookie(request, SESSION_COOKIE)
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run()
  return sessionCookie('', 0)
}

/** The session cookie, sent back to every /api address. HttpOnly: page scripts can't read it. SameSite=Lax: it comes back after Google sends the browser home. */
export const sessionCookie = (token: string, maxAgeSeconds: number): string => {
  return workerCookie(SESSION_COOKIE, token, '/api', maxAgeSeconds)
}
