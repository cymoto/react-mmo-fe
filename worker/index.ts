// The Cloudflare Worker for idle.cycat.dev.
//
// /api/* runs here; everything else is the built game in ./dist.
//   GET  /api/google/start     sign in with Google
//   GET  /api/google/callback  Google sends the browser back here
//   GET  /api/me               { signInOn, email } (email is null when signed out)
//   GET  /api/save             { save, savedAt } for the signed-in player (save is null if none yet)
//   PUT  /api/save             store the save (the body is the save's text)
//   POST /api/signout          sign this browser out

import type { Env } from './env'
import { finishSignIn, isConfigured, startSignIn } from './google'
import { json } from './helpers'
import { currentPlayer, endSession } from './sessions'

const SITE = 'https://idle.cycat.dev'
/** The biggest save accepted (a save is usually a few dozen KB). */
const MAX_SAVE_BYTES = 1_000_000

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    // Changes must come from the game's own page, so no other site can make a signed-in browser save.
    if (request.method !== 'GET' && request.headers.get('Origin') !== SITE) return json({ error: 'wrong origin' }, 403)
    return route(request, env, pathname)
  },
}

async function route(request: Request, env: Env, pathname: string): Promise<Response> {
  const key = `${request.method} ${pathname}`
  if (key === 'GET /api/google/start') return startSignIn(env)
  if (key === 'GET /api/google/callback') return finishSignIn(request, env)
  if (key === 'GET /api/me') return me(request, env)
  if (key === 'GET /api/save') return loadSave(request, env)
  if (key === 'PUT /api/save') return storeSave(request, env)
  if (key === 'POST /api/signout') return signOut(request, env)
  return json({ error: 'not found' }, 404)
}

async function me(request: Request, env: Env): Promise<Response> {
  const player = await currentPlayer(env, request)
  return json({ signInOn: isConfigured(env), email: player?.email ?? null })
}

async function loadSave(request: Request, env: Env): Promise<Response> {
  const player = await currentPlayer(env, request)
  if (!player) return json({ error: 'signed out' }, 401)
  const row = await env.DB.prepare('SELECT data, saved_at AS savedAt FROM saves WHERE google_id = ?')
    .bind(player.googleId)
    .first<{ data: string; savedAt: number }>()
  return json({ save: row?.data ?? null, savedAt: row?.savedAt ?? null })
}

async function storeSave(request: Request, env: Env): Promise<Response> {
  const player = await currentPlayer(env, request)
  if (!player) return json({ error: 'signed out' }, 401)
  const text = await request.text()
  if (text.length === 0 || text.length > MAX_SAVE_BYTES) return json({ error: 'bad size' }, 413)
  await env.DB.prepare(
    'INSERT INTO saves (google_id, data, saved_at) VALUES (?, ?, ?) ON CONFLICT (google_id) DO UPDATE SET data = excluded.data, saved_at = excluded.saved_at',
  )
    .bind(player.googleId, text, Date.now())
    .run()
  return json({ ok: true })
}

async function signOut(request: Request, env: Env): Promise<Response> {
  const cookie = await endSession(env, request)
  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie } })
}
