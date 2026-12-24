/**
 * Talking to the Worker's save endpoints (worker/index.ts) from the page.
 *
 * fetch() is the browser's way to ask a server for something. The session
 * cookie that Google sign-in set goes along by itself, because the page and
 * the Worker share the same address.
 */
import type { GameState } from '../../core/gameState'
import { readSave, writeSave } from '../../core/saving/saveFormat'

/** Who's signed in. signInOn is false until the Google secrets are set in Cloudflare. */
export interface Account {
  signInOn: boolean
  /** The Google email signed in on this browser, or null when signed out. */
  email: string | null
}

/** Where to send the browser to sign in with Google. */
export const SIGN_IN_ADDRESS = '/api/google/start'

/** Who's signed in, or signed out with sign-in off if the Worker can't be reached (like when running locally). */
export async function fetchAccount(): Promise<Account> {
  try {
    const response = await fetch('/api/me')
    if (!response.ok) return { signInOn: false, email: null }
    return (await response.json()) as Account
  } catch {
    return { signInOn: false, email: null }
  }
}

/** The signed-in player's online save, or null if they have none yet (or it can't be read). */
export async function fetchOnlineSave(): Promise<GameState | null> {
  const response = await fetch('/api/save')
  if (!response.ok) throw new Error(`The save server answered ${response.status}`)
  const { save } = (await response.json()) as { save: string | null }
  return save === null ? null : readSave(save)
}

/**
 * Stores the game online. keepalive lets the upload finish even when the tab is closing
 * (browsers only allow that for small bodies, so big saves go without it).
 */
export async function uploadSave(state: GameState): Promise<boolean> {
  const body = writeSave(state)
  try {
    const response = await fetch('/api/save', { method: 'PUT', body, keepalive: body.length < 60_000 })
    return response.ok
  } catch {
    return false
  }
}

/** Signs this browser out of Google sign-in (the game stays saved in this browser). */
export async function signOut(): Promise<void> {
  await fetch('/api/signout', { method: 'POST' })
}
