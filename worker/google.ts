// "Sign in with Google", worked the same way as sup.cycat.dev's sign-in.
//
// 1. /api/google/start makes a one-time state (kept hashed in D1 and in a cookie) and sends the
//    browser to Google, asking only for openid + email.
// 2. Google sends the browser back to /api/google/callback with a code. We check the state,
//    swap the code for Google's ID token, check it's for this app and a verified email, and
//    start a session. Google keeps no token here.
// Needs the Worker secrets GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.

import type { Env } from './env'
import { readCookie, randomToken, redirect, sha256, workerCookie } from './helpers'
import { isAllowedEmail } from './allowedEmail'
import { startSession } from './sessions'

const REDIRECT_URI = 'https://idle.cycat.dev/api/google/callback'
const STATE_COOKIE = 'idle_oauth_state'
/** How long a started sign-in can take before its state stops working: 10 minutes. */
const STATE_MS = 10 * 60 * 1000
/** Most unfinished sign-ins kept at once, so nobody can fill the table by starting sign-ins. */
const MAX_OPEN_SIGN_INS = 200

/** Who signed in, as Google tells us: their Google account id (`sub`) and email. */
export interface GoogleUser {
  sub: string
  email: string
}

/** True once the Google sign-in secrets are set on the worker. */
export function isConfigured(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
}

/** Sends the browser to Google's sign-in page. */
export async function startSignIn(env: Env): Promise<Response> {
  if (!isConfigured(env)) return redirect('/?signin=off', [])
  if (await tooManyOpenSignIns(env)) return redirect('/?signin=error', [])

  const state = randomToken()
  await rememberState(env, state)
  return redirect(googleSignInAddress(env.GOOGLE_CLIENT_ID ?? '', state), [stateCookie(state, STATE_MS / 1000)])
}

/** Google sends the browser back here. Always answers by sending the browser to the game. */
export async function finishSignIn(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const state = url.searchParams.get('state') ?? ''
  const code = url.searchParams.get('code') ?? ''
  const clear = stateCookie('', 0)
  const fail = redirect('/?signin=error', [clear])

  // The state must match the cookie this browser got at the start, and be one we made (used up here).
  const stateOk = state !== '' && readCookie(request, STATE_COOKIE) === state && (await useState(env, state))
  if (!stateOk || !code || !isConfigured(env)) return fail

  const user = await signInClaims(env, code)
  // Only the one allowed account may sign in (worker/allowedEmail.ts).
  if (!user || !(await isAllowedEmail(user.email, env.ALLOWED_EMAIL_SHA256))) return fail
  return redirect('/?signin=done', [clear, await startSession(env, user.sub, user.email)])
}

/** True when MAX_OPEN_SIGN_INS sign-ins are already started and not yet finished or expired. */
async function tooManyOpenSignIns(env: Env): Promise<boolean> {
  const open = await env.DB.prepare('SELECT COUNT(*) AS n FROM oauth_states WHERE expires_at > ?').bind(Date.now()).first<{ n: number }>()
  return (open?.n ?? 0) >= MAX_OPEN_SIGN_INS
}

/** Clears out expired states and stores the hash of this new one, good for STATE_MS. */
async function rememberState(env: Env, state: string): Promise<void> {
  const now = Date.now()
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at < ?').bind(now),
    env.DB.prepare('INSERT INTO oauth_states (state_hash, expires_at) VALUES (?, ?)').bind(await sha256(state), now + STATE_MS),
  ])
}

/** The address of Google's sign-in page for this app, asking only for the player's email. */
export function googleSignInAddress(clientId: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email',
    prompt: 'select_account',
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`
}

/** True once, for a state we made in the last 10 minutes. Each works only once. */
async function useState(env: Env, state: string): Promise<boolean> {
  const { meta } = await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash = ? AND expires_at > ?')
    .bind(await sha256(state), Date.now())
    .run()
  return meta.changes === 1
}

/**
 * Swaps the code for Google's ID token and reads who signed in, or null if anything is off.
 * The token comes straight from Google over HTTPS in exchange for the code and our secret,
 * so its signature needn't be checked again (OpenID Connect allows this).
 */
async function signInClaims(env: Env, code: string): Promise<GoogleUser | null> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID ?? '',
      client_secret: env.GOOGLE_CLIENT_SECRET ?? '',
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
    }),
  })
  if (!response.ok) return null
  const { id_token: idToken } = (await response.json()) as { id_token?: string }
  const claims = idToken ? readJwtPayload(idToken) : null
  return claims ? trustedUser(claims, env.GOOGLE_CLIENT_ID, Date.now()) : null
}

/**
 * Who signed in, if the token's claims check out, or null: it must come from Google (iss), be
 * meant for this app (aud), not have expired (exp, in seconds), and carry a verified email.
 */
export function trustedUser(claims: Record<string, unknown>, clientId: string | undefined, nowMs: number): GoogleUser | null {
  const fromGoogle = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com'
  const forThisApp = claims.aud === clientId
  const fresh = typeof claims.exp === 'number' && claims.exp * 1000 > nowMs
  const ok = fromGoogle && forThisApp && fresh && claims.email_verified === true && typeof claims.sub === 'string' && typeof claims.email === 'string'
  return ok ? { sub: claims.sub as string, email: claims.email as string } : null
}

/**
 * The middle part of a JWT (the claims), decoded from base64url, or null if it can't be read.
 * A JWT is three base64url parts joined by dots: header.claims.signature. base64url uses - and _
 * where plain base64 uses + and /, and drops the = padding, so both are put back before atob.
 */
export function readJwtPayload(jwt: string): Record<string, unknown> | null {
  try {
    const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '=')))
  } catch {
    return null
  }
}

/** The cookie that holds the sign-in's state, only sent back to /api/google (SameSite=Lax so it comes back from Google). */
export function stateCookie(state: string, maxAgeSeconds: number): string {
  return workerCookie(STATE_COOKIE, state, '/api/google', maxAgeSeconds)
}
