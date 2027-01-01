// "Sign in with Google", worked the same way as sup.cycat.dev's sign-in.
//
// 1. /api/google/start makes a one-time state (kept hashed in D1 and in a cookie) and sends the
//    browser to Google, asking only for openid + email.
// 2. Google sends the browser back to /api/google/callback with a code. We check the state,
//    swap the code for Google's ID token, check it's for this app and a verified email, and
//    start a session. Google keeps no token here.
// Needs the Worker secrets GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
//
// The one-time state is kept in oauthState.ts, and Google's answer (its ID token) is read in googleToken.ts.

import { MILLISECONDS_PER_SECOND } from '../src/core/timeUnits'
import type { Env } from './env'
import { randomToken, redirect } from './http'
import { maySignIn } from './allowedEmail'
import { REDIRECT_URI, signInClaims } from './googleToken'
import { readStateCookie, rememberState, stateCookie, STATE_MS, tooManyOpenSignIns, useState } from './oauthState'
import { startSession } from './sessions'

/** True once the Google sign-in secrets are set on the worker. */
export const isConfigured = (env: Env): boolean => {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
}

/** Sends the browser to Google's sign-in page. */
export const startSignIn = async (env: Env): Promise<Response> => {
  if (!isConfigured(env)) return redirect('/?signin=off', [])
  if (await tooManyOpenSignIns(env)) return redirect('/?signin=error', [])

  const state = randomToken()
  await rememberState(env, state)
  return redirect(googleSignInAddress(env.GOOGLE_CLIENT_ID ?? '', state), [stateCookie(state, STATE_MS / MILLISECONDS_PER_SECOND)])
}

/** Google sends the browser back here. Always answers by sending the browser to the game. */
export const finishSignIn = async (request: Request, env: Env): Promise<Response> => {
  const url = new URL(request.url)
  const state = url.searchParams.get('state') ?? ''
  const code = url.searchParams.get('code') ?? ''
  const clear = stateCookie('', 0)
  const fail = redirect('/?signin=error', [clear])

  // The state must match the cookie this browser got at the start, and be one we made (used up here).
  const stateOk = state !== '' && readStateCookie(request) === state && (await useState(env, state))
  if (!stateOk || !code || !isConfigured(env)) return fail

  const user = await signInClaims(env, code)
  // Only the admin and the emails on the allow list may sign in (worker/allowedEmail.ts).
  if (!user || !(await maySignIn(env, user.email))) return fail
  return redirect('/?signin=done', [clear, await startSession(env, user.sub, user.email)])
}

/** The address of Google's sign-in page for this app, asking only for the player's email. */
export const googleSignInAddress = (clientId: string, state: string): string => {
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
