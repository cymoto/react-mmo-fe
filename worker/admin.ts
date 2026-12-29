// The admin's routes, for the game's Admin tab.
//
// Only the admin may use them (the account whose email hash is ALLOWED_EMAIL_SHA256, see allowedEmail.ts).
// The check happens here on the server for every request, so hiding the tab in the game is only for looks.
//   GET    /api/admin/accounts         { accounts: [{ googleId, email, joinedAt, lastSavedAt }] }
//   POST   /api/admin/accounts/remove  { googleId } deletes that account (not the admin's own)
//   GET    /api/admin/allowed          { emails: [{ email, addedAt }] } the allow list
//   POST   /api/admin/allowed          { email } lets that email sign in
//   DELETE /api/admin/allowed          { email } takes it off the list again
//   POST   /api/admin/gift             { googleId, tier, count } gives a player money (see gifts.ts)
// Times are milliseconds since 1970, like the rest of the Worker.

import { cleanEmail, isAdminEmail, looksLikeEmail } from './allowedEmail'
import type { Env } from './env'
import { addGift, isGiftCount, isMoneyTier } from './gifts'
import { json, readJsonObject } from './helpers'
import { currentPlayer } from './sessions'

/** The signed-in player, as sessions.ts gives them. */
type Player = { googleId: string; email: string }

/** An admin route: like any route, and it's told who the admin is. */
type AdminHandler = (request: Request, env: Env, admin: Player) => Promise<Response>

/** True when this signed-in player is the admin. */
export const isAdmin = async (env: Env, player: Player | null): Promise<boolean> => {
  return player !== null && (await isAdminEmail(player.email, env.ALLOWED_EMAIL_SHA256))
}

/** Wraps an admin route so it only runs for the admin: 401 when signed out, 403 for anyone else. */
export const adminOnly = (handler: AdminHandler): (request: Request, env: Env) => Promise<Response> => {
  return async (request, env) => {
    const player = await currentPlayer(env, request)
    if (!player) return json({ error: 'signed out' }, 401)
    if (!(await isAdmin(env, player))) return json({ error: 'admin only' }, 403)
    return handler(request, env, player)
  }
}

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------

/**
 * Every account, in the order they joined: email, when they joined, and when they last saved.
 * LEFT JOIN keeps players with no save yet (their lastSavedAt is null). rowid is the order rows were added.
 */
export const listAccounts: AdminHandler = async (_request, env) => {
  const { results } = await env.DB.prepare(
    `SELECT players.google_id AS googleId, players.email AS email, players.created_at AS joinedAt, saves.saved_at AS lastSavedAt
     FROM players LEFT JOIN saves ON saves.google_id = players.google_id
     ORDER BY players.created_at, players.rowid`,
  ).all()
  return json({ accounts: results })
}

/**
 * Deletes an account for good: it's taken off the allow list (so it can't sign in again), and its
 * player row, sessions (signing it out everywhere), save and gifts are deleted, all in one batch.
 * The admin can't remove their own account.
 */
export const removeAccount: AdminHandler = async (request, env, admin) => {
  const { googleId } = await readJsonObject(request)
  if (typeof googleId !== 'string') return json({ error: 'no account' }, 400)
  if (googleId === admin.googleId) return json({ error: "can't remove yourself" }, 400)
  const email = await emailOf(env, googleId)
  if (email === null) return json({ error: 'no such account' }, 404)
  await env.DB.batch([
    env.DB.prepare('DELETE FROM allowed_emails WHERE email = ?').bind(cleanEmail(email)),
    ...['players', 'sessions', 'saves', 'gifts'].map((table) => env.DB.prepare(`DELETE FROM ${table} WHERE google_id = ?`).bind(googleId)),
  ])
  return json({ ok: true })
}

/** The email of the account with this Google id, or null when there's no such account. */
const emailOf = async (env: Env, googleId: string): Promise<string | null> => {
  const row = await env.DB.prepare('SELECT email FROM players WHERE google_id = ?').bind(googleId).first<{ email: string }>()
  return row?.email ?? null
}

// ---------------------------------------------------------------------------
// The allow list
// ---------------------------------------------------------------------------

/** The allow list, oldest first. */
export const listAllowed: AdminHandler = async (_request, env) => {
  const { results } = await env.DB.prepare('SELECT email, added_at AS addedAt FROM allowed_emails ORDER BY added_at, email').all()
  return json({ emails: results })
}

/** Lets one more email sign in. Adding an email that's already on the list changes nothing. */
export const addAllowed: AdminHandler = async (request, env) => {
  const email = await emailFromBody(request)
  if (email === null) return json({ error: 'not an email' }, 400)
  await env.DB.prepare('INSERT INTO allowed_emails (email, added_at) VALUES (?, ?) ON CONFLICT (email) DO NOTHING').bind(email, Date.now()).run()
  return json({ ok: true })
}

/** Takes an email off the allow list. That player is signed out on their next request (see sessions.ts). */
export const removeAllowed: AdminHandler = async (request, env) => {
  const email = await emailFromBody(request)
  if (email === null) return json({ error: 'not an email' }, 400)
  await env.DB.prepare('DELETE FROM allowed_emails WHERE email = ?').bind(email).run()
  return json({ ok: true })
}

/** The body's email, cleaned up (see cleanEmail), or null when it's missing or not shaped like an email. */
const emailFromBody = async (request: Request): Promise<string | null> => {
  const { email } = await readJsonObject(request)
  if (typeof email !== 'string') return null
  const cleaned = cleanEmail(email)
  return looksLikeEmail(cleaned) ? cleaned : null
}

// ---------------------------------------------------------------------------
// Giving money
// ---------------------------------------------------------------------------

/**
 * Gives a player some money: `count` of one tier, like 5 gold or 5 diamond. It waits in the gifts table
 * until their game picks it up (see gifts.ts). Only giving is possible, never taking away.
 */
export const giveGift: AdminHandler = async (request, env) => {
  const { googleId, tier, count } = await readJsonObject(request)
  if (typeof googleId !== 'string' || !isMoneyTier(tier) || !isGiftCount(count)) return json({ error: 'bad gift' }, 400)
  if ((await emailOf(env, googleId)) === null) return json({ error: 'no such account' }, 404)
  await addGift(env, googleId, tier as string, count as string)
  return json({ ok: true })
}
