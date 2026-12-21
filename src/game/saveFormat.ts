/**
 * Turning a game state into text to save, and back again.
 * Where the text is stored (the browser now, an account later) is up to the caller.
 */
import { SAVE_VERSION, type GameState } from './gameState'

/** The game state as text, ready to store. */
export function writeSave(state: GameState): string {
  return JSON.stringify(state)
}

/** Reads saved text back into a game state, or gives null if the text isn't a save this version can read. */
export function readSave(text: string): GameState | null {
  const data = parseJson(text)
  return isGameState(data) ? data : null
}

/** JSON.parse that gives null instead of throwing on bad text. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** Checks that some loaded data has every field a GameState needs. */
function isGameState(data: unknown): data is GameState {
  if (typeof data !== 'object' || data === null) return false
  const fields = data as Record<string, unknown>
  return (
    fields.version === SAVE_VERSION &&
    typeof fields.copper === 'number' &&
    typeof fields.lastTickAt === 'number'
  )
}
