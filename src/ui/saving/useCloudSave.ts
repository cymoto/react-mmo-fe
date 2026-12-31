/**
 * useCloudSave: saving online for a player signed in with Google.
 *
 * When the page opens it asks the Worker who's signed in. If someone is, it
 * fetches their online save and plays whichever save was played last (this
 * browser's or the online one, see pickNewerSave). Only after that does it
 * start uploading: every 30 seconds and when the tab is hidden or closed.
 * Signed out, nothing changes: the game keeps saving in this browser only.
 */
import { useEffect, useRef, useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { pickNewerSave } from '../../core/saving/cloudSave'
import type { GameState } from '../../core/gameState'
import { fetchAccount, fetchOnlineSave, signOut, SIGNED_OUT, type Account } from './cloudApi'
import { useEveryAndOnLeave } from './useEveryAndOnLeave'
import { syncOnline } from './syncOnline'
import type { GameMessage } from '../gameMessage'

/** How often to sync online (pick up gifts, then save) while signed in. */
const UPLOAD_EVERY_MS = 30_000

/** What the page shows about the online save. */
export interface CloudSave {
  account: Account
  /** 'checking' while the page asks the Worker; 'error' if the last online save or load failed. */
  status: 'checking' | 'ready' | 'error'
  /** A note from the sign-in that just finished ('done' or 'error'), shown once. */
  signInNote: string | null
  signOut: () => void
}

export const useCloudSave = (latestState: { current: GameState }, dispatch: (message: GameMessage) => void): CloudSave => {
  const [account, setAccount] = useState<Account>(SIGNED_OUT)
  const [status, setStatus] = useState<CloudSave['status']>('checking')
  const [signInNote] = useState(readSignInNote)

  useAccountCheck(latestState, dispatch, setAccount, setStatus)

  // Syncs only start once the check above has finished, so an old save can't be uploaded
  // over a newer online one before the newer one has been loaded.
  const uploading = account.email !== null && status !== 'checking'
  const sync = (leaving: boolean) => syncOnline(latestState, dispatch, leaving).then((ok) => setStatus(ok ? 'ready' : 'error'))
  useSyncOnceWhenOn(sync, uploading)
  useEveryAndOnLeave(sync, UPLOAD_EVERY_MS, uploading)

  const signOutHere = () => {
    signOut().finally(() => setAccount((old) => ({ ...old, email: null, isAdmin: false })))
  }
  return { account, status, signInNote, signOut: signOutHere }
}

/**
 * Once, when the page opens: asks the Worker who's signed in, and if someone is, loads the
 * newer save. `cancelled` stops a slow answer from changing anything after the page has gone.
 */
const useAccountCheck = (
  latestState: { current: GameState },
  dispatch: (message: GameMessage) => void,
  setAccount: (account: Account) => void,
  setStatus: (status: CloudSave['status']) => void,
): void => {
  useEffect(() => {
    let cancelled = false
    fetchAccount()
      .then(async (found) => {
        if (cancelled) return
        setAccount(found)
        if (found.email) await loadNewerSave(latestState.current, dispatch)
        if (!cancelled) setStatus('ready')
      })
      .catch(() => !cancelled && setStatus('error'))
    return () => {
      cancelled = true
    }
  }, [latestState, dispatch, setAccount, setStatus])
}

/** Runs one sync as soon as syncing switches on (right after the page's sign-in check), so waiting gifts show up at once. */
const useSyncOnceWhenOn = (sync: (leaving: boolean) => void, on: boolean): void => {
  // A ref holds the newest sync function without making the effect run again on every redraw.
  const latestSync = useRef(sync)
  latestSync.current = sync
  useEffect(() => {
    if (on) latestSync.current(false)
  }, [on])
}

/** Plays the online save instead of this browser's when it was played later. */
const loadNewerSave = async (browser: GameState, dispatch: (message: GameMessage) => void): Promise<void> => {
  const online = await fetchOnlineSave()
  const newer = pickNewerSave(browser, online)
  if (newer && newer !== browser) {
    // The online save has been closed since it was saved, so the rules count the time away, as on any opening.
    dispatch({ type: 'loadGame', state: applyAction(newer, { type: 'resume', now: Date.now(), player: LOCAL_PLAYER }) })
  }
}

/** After Google sends the browser back, the address ends in ?signin=done or ?signin=error. Read it once and tidy the address. */
const readSignInNote = (): string | null => {
  const note = new URLSearchParams(window.location.search).get('signin')
  if (note) window.history.replaceState(null, '', window.location.pathname)
  return note
}
