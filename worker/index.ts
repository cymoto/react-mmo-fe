// The Cloudflare Worker for idle.cycat.dev.
//
// /api/* runs here; everything else is the built game in ./dist.
//   GET  /api/google/start     sign in with Google
//   GET  /api/google/callback  Google sends the browser back here
//   GET  /api/me               { signInOn, email, isAdmin } (email is null when signed out)
//   GET  /api/save             { save, savedAt } for the signed-in player (save is null if none yet; saves.ts)
//   PUT  /api/save             store the save (the body is the save's text; saves.ts)
//   POST /api/signout          sign this browser out
//   GET  /api/gifts            money the admin gave the signed-in player, waiting to be picked up (gifts.ts)
//   POST /api/gifts/claim      the game has added those gifts (gifts.ts)
//   /api/admin/...             the Admin tab's routes, for the admin only (listed in admin.ts)

import { addAllowed, adminOnly, giveGift, isAdmin, listAccounts, listAllowed, removeAccount, removeAllowed } from './admin'
import type { Env } from './env'
import { claimGifts, listGifts } from './gifts'
import { finishSignIn, isConfigured, startSignIn } from './google'
import { json } from './helpers'
import { isAllowedOrigin } from './origin'
import { loadSave, storeSave } from './saves'
import { currentPlayer, endSession } from './sessions'

/** Sends the request to the handler for its method and path, or answers 404. */
const route = async (request: Request, env: Env, pathname: string): Promise<Response> => {
  const handler = findRoute(request.method, pathname)
  return handler ? handler(request, env) : json({ error: 'not found' }, 404)
}

/** The handler for this method and path, or undefined when there's none (a 404). */
const findRoute = (method: string, pathname: string): Handler | undefined => {
  const key = `${method} ${pathname}`
  // Object.hasOwn skips names every object has (like "toString"), so only the routes above match.
  return Object.hasOwn(ROUTES, key) ? ROUTES[key] : undefined
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    // Changes must come from the game's own page, so no other site can make a signed-in browser save.
    if (!isAllowedOrigin(request.method, request.headers.get('Origin'))) return json({ error: 'wrong origin' }, 403)
    return route(request, env, pathname)
  },
}

/** Answers one /api request. Each handler gets the request and the Worker's bindings. */
type Handler = (request: Request, env: Env) => Promise<Response>

/** Who's signed in on this browser, whether they're the admin (the game then shows the Admin tab), and whether sign-in is switched on at all. */
const me = async (request: Request, env: Env): Promise<Response> => {
  const player = await currentPlayer(env, request)
  return json({ signInOn: isConfigured(env), email: player?.email ?? null, isAdmin: await isAdmin(env, player) })
}

/** Signs this browser out. (Its answer has no Cache-Control header, unlike json().) */
const signOut = async (request: Request, env: Env): Promise<Response> => {
  const cookie = await endSession(env, request)
  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie } })
}

/** Every /api address, keyed by method and path like "GET /api/me" (the list at the top of this file). */
const ROUTES: Record<string, Handler> = {
  'GET /api/google/start': (_request, env) => startSignIn(env),
  'GET /api/google/callback': finishSignIn,
  'GET /api/me': me,
  'GET /api/save': loadSave,
  'PUT /api/save': storeSave,
  'POST /api/signout': signOut,
  'GET /api/gifts': listGifts,
  'POST /api/gifts/claim': claimGifts,
  // Every admin route goes through adminOnly, which turns away anyone who isn't the admin.
  'GET /api/admin/accounts': adminOnly(listAccounts),
  'POST /api/admin/accounts/remove': adminOnly(removeAccount),
  'GET /api/admin/allowed': adminOnly(listAllowed),
  'POST /api/admin/allowed': adminOnly(addAllowed),
  'DELETE /api/admin/allowed': adminOnly(removeAllowed),
  'POST /api/admin/gift': adminOnly(giveGift),
}
