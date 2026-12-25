/**
 * Turning a game state into text to save, and back again.
 * Where the text is stored (the browser now, an account later) is up to the caller.
 *
 * Old saves are upgraded step by step (see saveUpgrades.ts): a version 1 save
 * becomes version 2, then version 3, and so on, until it matches SAVE_VERSION.
 */
import { SAVE_VERSION, type GameState } from '../gameState'
import { isRecord, type SaveData } from './saveData'
import { upgradeOldSave } from './saveUpgrades'
import { withEveryTroopKind } from './missingTroopKinds'
import { withEveryHeroLook } from './missingHeroLooks'

/** The game state as text, ready to store. */
export function writeSave(state: GameState): string {
  return JSON.stringify(state)
}

/**
 * Reads saved text back into a game state, or gives null if the text isn't a save this version can read.
 * After the upgrades, troop kinds added since the save was written are filled in as 0 (see missingTroopKinds.ts),
 * and any hero with a missing or broken look gets a new one (see missingHeroLooks.ts).
 */
export function readSave(text: string): GameState | null {
  const data = withEveryHeroLook(withEveryTroopKind(upgradeOldSave(parseJson(text))))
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

/**
 * Checks that some loaded data has every field a GameState needs. It checks
 * the shape (a number here, a list there), not every value inside, so a
 * save from this version reads back but a broken file gives null.
 */
function isGameState(data: unknown): data is GameState {
  return (
    isRecord(data) &&
    data.version === SAVE_VERSION &&
    hasMoneyAndClock(data) &&
    hasWorldMap(data.map) &&
    (data.awayEarnings === null || isRecord(data.awayEarnings)) &&
    hasHeroesAndArmory(data) &&
    hasQuests(data) &&
    hasMail(data.mail) &&
    hasFights(data)
  )
}

/** The copper, the clock and the dice's seed. */
function hasMoneyAndClock(data: SaveData): boolean {
  return typeof data.copper === 'number' && typeof data.lastTickAt === 'number' && typeof data.seed === 'number'
}

/** The world map: its villages, convoys on the roads, supplies and its own clock. */
function hasWorldMap(map: unknown): boolean {
  return isRecord(map) && Array.isArray(map.villages) && Array.isArray(map.convoys) && isRecord(map.supplies) && typeof map.clock === 'number'
}

/** The roster, the inn and the armory's stash. */
function hasHeroesAndArmory(data: SaveData): boolean {
  return (
    typeof data.nextAdventurerNumber === 'number' &&
    Array.isArray(data.adventurers) &&
    Array.isArray(data.recruits) &&
    typeof data.recruitsRefreshAt === 'number' &&
    Array.isArray(data.stash)
  )
}

/** The quest board, the quest under way (or null) and the last quest's result (or null). */
function hasQuests(data: SaveData): boolean {
  return (
    Array.isArray(data.questOffers) &&
    typeof data.nextQuestNumber === 'number' &&
    (data.activeQuest === null || isRecord(data.activeQuest)) &&
    (data.questResult === null || isRecord(data.questResult))
  )
}

/** The inbox and its letters. */
function hasMail(mail: unknown): boolean {
  return isRecord(mail) && Array.isArray(mail.letters)
}

/**
 * The fights waiting for the player, the next fight's number, the last fight's
 * result (or null) and the troop upkeep owed. (A version 30 save made before
 * the fight result was added has none, which reads as no result.)
 */
function hasFights(data: SaveData): boolean {
  const result = data.fightResult
  return (
    Array.isArray(data.fights) &&
    typeof data.nextFightNumber === 'number' &&
    (result === undefined || result === null || isRecord(result)) &&
    typeof data.upkeepOwed === 'number'
  )
}
