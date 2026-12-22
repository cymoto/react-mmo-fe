/**
 * Turning a game state into text to save, and back again.
 * Where the text is stored (the browser now, an account later) is up to the caller.
 *
 * Old saves are upgraded step by step (see saveUpgrades.ts): a version 1 save
 * becomes version 2, then version 3, and so on, until it matches SAVE_VERSION.
 */
import { SAVE_VERSION, type GameState } from './gameState'
import { isRecord, upgradeOldSave } from './saveUpgrades'

/** The game state as text, ready to store. */
export function writeSave(state: GameState): string {
  return JSON.stringify(state)
}

/** Reads saved text back into a game state, or gives null if the text isn't a save this version can read. */
export function readSave(text: string): GameState | null {
  const data = upgradeOldSave(parseJson(text))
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
  if (!isRecord(data)) return false
  return (
    data.version === SAVE_VERSION &&
    typeof data.copper === 'number' &&
    typeof data.lastTickAt === 'number' &&
    isRecord(data.map) &&
    Array.isArray(data.map.villages) &&
    Array.isArray(data.map.convoys) &&
    isRecord(data.map.supplies) &&
    typeof data.map.clock === 'number' &&
    (data.awayEarnings === null || isRecord(data.awayEarnings)) &&
    typeof data.seed === 'number' &&
    typeof data.nextAdventurerNumber === 'number' &&
    Array.isArray(data.adventurers) &&
    Array.isArray(data.recruits) &&
    typeof data.recruitsRefreshAt === 'number' &&
    Array.isArray(data.stash) &&
    Array.isArray(data.questOffers) &&
    typeof data.nextQuestNumber === 'number' &&
    (data.activeQuest === null || isRecord(data.activeQuest)) &&
    (data.questResult === null || isRecord(data.questResult)) &&
    isRecord(data.mail) &&
    Array.isArray(data.mail.letters)
  )
}
