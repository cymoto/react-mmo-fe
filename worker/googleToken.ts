// Reading Google's answer at the end of a sign-in (see google.ts): swapping the code for
// Google's ID token, and checking that the token is for this app and a verified email.

import { MILLISECONDS_PER_SECOND } from '../src/core/timeUnits'
import type { Env } from './env'

/** Where Google sends the browser back. It must be the same on both steps of the sign-in. */
export const REDIRECT_URI = 'https://idle.cycat.dev/api/google/callback'

/** Who signed in, as Google tells us: their Google account id (`sub`) and email. */
export interface GoogleUser {
  sub: string
  email: string
}

/**
 * Swaps the code for Google's ID token and reads who signed in, or null if anything is off.
 * The token comes straight from Google over HTTPS in exchange for the code and our secret,
 * so its signature needn't be checked again (OpenID Connect allows this).
 */
export const signInClaims = async (env: Env, code: string): Promise<GoogleUser | null> => {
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
export const trustedUser = (claims: Record<string, unknown>, clientId: string | undefined, nowMs: number): GoogleUser | null => {
  const fromGoogle = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com'
  const forThisApp = claims.aud === clientId
  const fresh = typeof claims.exp === 'number' && claims.exp * MILLISECONDS_PER_SECOND > nowMs
  const ok = fromGoogle && forThisApp && fresh && claims.email_verified === true && typeof claims.sub === 'string' && typeof claims.email === 'string'
  return ok ? { sub: claims.sub as string, email: claims.email as string } : null
}

/**
 * The middle part of a JWT (the claims), decoded from base64url, or null if it can't be read.
 * A JWT is three base64url parts joined by dots: header.claims.signature. base64url uses - and _
 * where plain base64 uses + and /, and drops the = padding, so both are put back before atob.
 */
export const readJwtPayload = (jwt: string): Record<string, unknown> | null => {
  try {
    const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '=')))
  } catch {
    return null
  }
}
