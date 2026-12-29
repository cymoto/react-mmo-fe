// Gifts: money the admin gives a player (from the Admin tab, see admin.ts).
//
// A gift waits in the gifts table (migrations/0002_admin.sql) until the player's game picks it up.
// The game asks for its waiting gifts when it syncs (GET /api/gifts), adds the money with the
// receiveGifts rule, saves, and only then says it has them (POST /api/gifts/claim). That way the money
// goes into the game itself, so an open game can't save over it, and a gift is never lost on the way.
//   GET  /api/gifts        { gifts: [{ id, tier, count }] } waiting for the signed-in player
//   POST /api/gifts/claim  { ids } marks those of the player's own gifts as picked up

import { MAX_GIFT_DIGITS } from '../src/config/gifts'
import { MONEY_TIERS } from '../src/config/money'
import type { Env } from './env'
import { json, readJsonObject } from './helpers'
import { currentPlayer } from './sessions'

/** The most gift ids one claim can name (a game never has this many waiting). */
const MAX_CLAIM_IDS = 100

/** One waiting gift as the game gets it: count is a whole number written as text (money is a BigInt in the game). */
export interface Gift {
  id: number
  tier: string
  count: string
}

/** True when this is the id of one of the money tiers, like 'gold' or 'diamond' (src/config/money.ts). */
export const isMoneyTier = (tier: unknown): boolean => {
  return MONEY_TIERS.some((each) => each.id === tier)
}

/** True for a whole number above 0 written as text, with no leading 0, and at most MAX_GIFT_DIGITS digits. */
export const isGiftCount = (count: unknown): boolean => {
  return typeof count === 'string' && new RegExp(`^[1-9][0-9]{0,${MAX_GIFT_DIGITS - 1}}$`).test(count)
}

/** Stores a gift for this player, waiting for their game to pick it up. */
export const addGift = async (env: Env, googleId: string, tier: string, count: string): Promise<void> => {
  await env.DB.prepare('INSERT INTO gifts (google_id, tier, count, created_at) VALUES (?, ?, ?, ?)').bind(googleId, tier, count, Date.now()).run()
}

/** GET /api/gifts: the signed-in player's gifts not picked up yet, oldest first. */
export const listGifts = async (request: Request, env: Env): Promise<Response> => {
  const player = await currentPlayer(env, request)
  if (!player) return json({ error: 'signed out' }, 401)
  const { results } = await env.DB.prepare('SELECT id, tier, count FROM gifts WHERE google_id = ? AND delivered_at IS NULL ORDER BY id')
    .bind(player.googleId)
    .all<Gift>()
  return json({ gifts: results })
}

/**
 * POST /api/gifts/claim: marks the named gifts as picked up. Only the player's own gifts are touched,
 * and a gift already picked up stays as it was, so claiming twice does no harm.
 */
export const claimGifts = async (request: Request, env: Env): Promise<Response> => {
  const player = await currentPlayer(env, request)
  if (!player) return json({ error: 'signed out' }, 401)
  const { ids } = await readJsonObject(request)
  if (!isIdList(ids)) return json({ error: 'bad ids' }, 400)
  if (ids.length > 0) await env.DB.batch(ids.map((id) => markDelivered(env, player.googleId, id)))
  return json({ ok: true })
}

/** True for a list of up to MAX_CLAIM_IDS whole numbers. */
const isIdList = (ids: unknown): ids is number[] => {
  return Array.isArray(ids) && ids.length <= MAX_CLAIM_IDS && ids.every((id) => Number.isInteger(id))
}

/** The statement that marks one of this player's gifts as picked up now. */
const markDelivered = (env: Env, googleId: string, id: number) => {
  return env.DB.prepare('UPDATE gifts SET delivered_at = ? WHERE id = ? AND google_id = ? AND delivered_at IS NULL').bind(Date.now(), id, googleId)
}
