// Helpers for the worker tests: sign a test player in, and send the Worker a request as the game's page would.

import worker from '../index'
import type { Env } from '../env'
import { SITE } from '../origin'
import { startSession } from '../sessions'

/** Signs a player in (as a finished Google sign-in would) and gives back the Cookie header their browser would send. */
export const signIn = async (env: Env, googleId: string, email: string): Promise<string> => {
  const setCookie = await startSession(env, googleId, email)
  // "idle_session=abc; Path=/api; ..." -> "idle_session=abc"
  return setCookie.split(';')[0]
}

/** What a test request can carry: the player's cookie and a JSON body. */
interface RequestParts {
  cookie?: string
  body?: unknown
}

/** Sends one request to the Worker from the game's own page and reads the JSON answer. */
export const call = async (env: Env, method: string, path: string, parts: RequestParts = {}): Promise<{ status: number; body: any }> => {
  const headers = new Headers({ Origin: SITE })
  if (parts.cookie) headers.set('Cookie', parts.cookie)
  // A GET can't carry a body, so one is only sent with the other methods.
  const body = parts.body === undefined || method === 'GET' ? undefined : JSON.stringify(parts.body)
  const response = await worker.fetch(new Request(`${SITE}${path}`, { method, headers, body }), env)
  return { status: response.status, body: await response.json() }
}
