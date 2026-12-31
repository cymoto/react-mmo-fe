/**
 * Saving the game in this browser, using localStorage.
 *
 * localStorage is a small key/value store built into every browser.
 * It keeps text between visits, but only on this device and browser.
 * Signed in with Google, the game also saves online (see useCloudSave.ts).
 * During an admin's practice game nothing is written (see practiceGame.ts).
 */
import type { GameState } from '../../core/gameState'
import { readSave, writeSave } from '../../core/saving/saveFormat'
import { isPracticing } from './practiceGame'

/** The localStorage key the save lives under. */
const SAVE_KEY = 'idle-save'

/** Loads the saved game, or null if there is none (or it can't be read). */
export const loadFromBrowser = (): GameState | null => {
  const text = localStorage.getItem(SAVE_KEY)
  return text === null ? null : readSave(text)
}

/** Stores the game in this browser, replacing the old save. Does nothing during a practice game, so the real save stays as it was. */
export const saveToBrowser = (state: GameState): void => {
  if (isPracticing()) return
  localStorage.setItem(SAVE_KEY, writeSave(state))
}
