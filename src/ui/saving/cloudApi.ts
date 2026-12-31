/**
 * Talking to the Worker's save endpoints (worker/index.ts) from the page.
 *
 * fetch() is the browser's way to ask a server for something. The session
 * cookie that Google sign-in set goes along by itself, because the page and
 * the Worker share the same address.
 */
import type { GameState } from '../../core/gameState'
import { readSave, writeSave } from '../../core/saving/saveFormat'
import type { ReceivedGift } from '../../economy/gifts'
import { isPracticing } from './practiceGame'

/** Who's signed in. signInOn is false until the Google secrets are set in Cloudflare. */
export interface Account {
  signInOn: boolean
  /** The Google email signed in on this browser, or null when signed out. */
  email: string | null
  /** True for the admin (the game then shows the Admin tab; the Worker checks again on every admin request). */
  isAdmin: boolean
}

/** Signed out, with sign-in off: what the page assumes until the Worker answers, or when it can't be reached. */
export const SIGNED_OUT: Account = { signInOn: false, email: null, isAdmin: false }

/** Where to send the browser to sign in with Google. */
export const SIGN_IN_ADDRESS = '/api/google/start'

/** Who's signed in, or signed out with sign-in off if the Worker can't be reached (like when running locally). */
export const fetchAccount = async (): Promise<Account> => {
  try {
    const response = await fetch('/api/me')
    if (!response.ok) return SIGNED_OUT
    const found = (await response.json()) as Account
    // isAdmin is only true when the Worker says exactly true.
    return { ...found, isAdmin: found.isAdmin === true }
  } catch {
    return SIGNED_OUT
  }
}

/** The signed-in player's online save, or null if they have none yet (or it can't be read). */
export const fetchOnlineSave = async (): Promise<GameState | null> => {
  const response = await fetch('/api/save')
  if (!response.ok) throw new Error(`The save server answered ${response.status}`)
  const { save } = (await response.json()) as { save: string | null }
  return save === null ? null : readSave(save)
}

/**
 * Stores the game online. keepalive lets the upload finish even when the tab is closing
 * (browsers only allow that for small bodies, so big saves go without it).
 * During a practice game nothing is sent, and the answer is false (nothing went up).
 */
export const uploadSave = async (state: GameState): Promise<boolean> => {
  if (isPracticing()) return false
  const body = writeSave(state)
  try {
    const response = await fetch('/api/save', { method: 'PUT', body, keepalive: body.length < 60_000 })
    return response.ok
  } catch {
    return false
  }
}

/** Signs this browser out of Google sign-in (the game stays saved in this browser). */
export const signOut = async (): Promise<void> => {
  await fetch('/api/signout', { method: 'POST' })
}

/** Money the admin gave this player, waiting on the server to be picked up (none when it can't be reached). */
export const fetchGifts = async (): Promise<ReceivedGift[]> => {
  try {
    const response = await fetch('/api/gifts')
    if (!response.ok) return []
    const { gifts } = (await response.json()) as { gifts: ReceivedGift[] }
    return Array.isArray(gifts) ? gifts : []
  } catch {
    return []
  }
}

/**
 * Tells the server the game has added these gifts, so it stops handing them out. True when it heard.
 * During a practice game nothing is sent, so the gifts stay waiting for the real game.
 */
export const claimGifts = async (ids: number[]): Promise<boolean> => {
  if (isPracticing()) return false
  try {
    const response = await fetch('/api/gifts/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) })
    return response.ok
  } catch {
    return false
  }
}
