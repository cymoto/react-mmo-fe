/**
 * Saving the game in this browser, using localStorage.
 *
 * localStorage is a small key/value store built into every browser.
 * It keeps text between visits, but only on this device and browser.
 * (Saving to a Google account comes in phase 7.)
 */
import type { GameState } from '../game/gameState'
import { readSave, writeSave } from '../game/saveFormat'

/** The localStorage key the save lives under. */
const SAVE_KEY = 'idle-save'

/** Loads the saved game, or null if there is none (or it can't be read). */
export function loadFromBrowser(): GameState | null {
  const text = localStorage.getItem(SAVE_KEY)
  return text === null ? null : readSave(text)
}

/** Stores the game in this browser, replacing the old save. */
export function saveToBrowser(state: GameState): void {
  localStorage.setItem(SAVE_KEY, writeSave(state))
}
