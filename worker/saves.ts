// The online save: one row per player in the saves table (migrations/0001_cloud_saves.sql),
// read by GET /api/save and written by PUT /api/save (the routes are listed in index.ts).

import type { Env } from './env'
import { json } from './helpers'
import { currentPlayer } from './sessions'

/** The biggest save accepted (a save is usually a few dozen KB). */
const MAX_SAVE_BYTES = 1_000_000

/** The signed-in player's online save (null if they have none yet). */
export const loadSave = async (request: Request, env: Env): Promise<Response> => {
  const player = await currentPlayer(env, request)
  if (!player) return json({ error: 'signed out' }, 401)
  const row = await env.DB.prepare('SELECT data, saved_at AS savedAt FROM saves WHERE google_id = ?')
    .bind(player.googleId)
    .first<{ data: string; savedAt: number }>()
  return json({ save: row?.data ?? null, savedAt: row?.savedAt ?? null })
}

/** Stores the signed-in player's save, replacing any older one ("upsert": insert, or update on conflict). */
export const storeSave = async (request: Request, env: Env): Promise<Response> => {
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
