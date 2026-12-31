/**
 * Talking to the Worker's admin routes (worker/admin.ts) from the Admin tab.
 *
 * The Worker checks on every request that the signed-in player is the admin, so these only
 * work for the admin; anyone else gets an error (403).
 * During a practice game (src/ui/saving/practiceGame.ts) the requests that change accounts send nothing.
 */
import type { MoneyTierId } from '../../config/money'
import { isPracticing } from '../saving/practiceGame'

/** One registered account, as the Admin tab lists it. Times are milliseconds since 1970; lastSavedAt is null with no save yet. */
export interface AdminAccount {
  googleId: string
  email: string
  joinedAt: number
  lastSavedAt: number | null
}

/** One email on the allow list, and when it was added. */
export interface AllowedEmail {
  email: string
  addedAt: number
}

/** Every registered account, in the order they joined. */
export const fetchAccounts = async (): Promise<AdminAccount[]> => {
  const { accounts } = await getJson<{ accounts: AdminAccount[] }>('/api/admin/accounts')
  return accounts
}

/** The emails allowed to sign up, oldest first. */
export const fetchAllowedEmails = async (): Promise<AllowedEmail[]> => {
  const { emails } = await getJson<{ emails: AllowedEmail[] }>('/api/admin/allowed')
  return emails
}

/** Lets one more email sign in. */
export const allowEmail = (email: string): Promise<void> => {
  return sendJson('POST', '/api/admin/allowed', { email })
}

/** Takes an email off the allow list. */
export const disallowEmail = (email: string): Promise<void> => {
  return sendJson('DELETE', '/api/admin/allowed', { email })
}

/** Gives a player `count` of one money tier (count is a whole number as text, see adminText.ts). Their game picks it up on its next sync. */
export const giveMoney = (googleId: string, tier: MoneyTierId, count: string): Promise<void> => {
  return sendJson('POST', '/api/admin/gift', { googleId, tier, count })
}

/** Deletes an account, its sessions, save and gifts, and takes it off the allow list. */
export const removeAccount = (googleId: string): Promise<void> => {
  return sendJson('POST', '/api/admin/accounts/remove', { googleId })
}

/** GETs an address and reads its JSON answer, throwing if the Worker says no. */
const getJson = async <T>(address: string): Promise<T> => {
  const response = await fetch(address)
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return (await response.json()) as T
}

/** Sends a JSON body to an address, throwing if the Worker says no (or, during a practice game, without sending it). */
const sendJson = async (method: string, address: string, body: unknown): Promise<void> => {
  if (isPracticing()) throw new Error('Nothing is changed during a practice game')
  const response = await fetch(address, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
}
