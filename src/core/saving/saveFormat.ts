/**
 * Turning a game state into text to save, and back again.
 * Where the text is stored (this browser, or online with Google sign-in) is up to the caller.
 *
 * Version 40 (village unlocks) started everyone fresh (n: "Yes, wipe and build"), so
 * nothing upgrades an older save: a save from before it, in this browser or online,
 * reads as no save at all and the game opens on the character maker. The next save
 * then replaces the old one.
 */
import { SAVE_VERSION, type GameState } from '../gameState'
import { isRecord, type SaveData } from './saveData'
import { parseWithBigInts, stringifyWithBigInts } from './bigintJson'
import { withEveryTroopKind } from './missingTroopKinds'
import { withEveryHeroLook } from './missingHeroLooks'
import { withEveryBuildingKind } from './missingBuildingKinds'
import { withEveryResourceKind } from './missingResourceKinds'
import { withOpenTowns } from './missingOpenTowns'

/** The game state as text, ready to store. Money is a BigInt, which plain JSON can't hold, so it's tagged (see bigintJson.ts). */
export const writeSave = (state: GameState): string => {
  return stringifyWithBigInts(state)
}

/**
 * Reads saved text back into a game state, or gives null if the text isn't a save this
 * version can read (any save from before version 40 included). Troop
 * kinds added since the save was written are filled in as 0 (see missingTroopKinds.ts), so
 * are building kinds (see missingBuildingKinds.ts) and resource kinds in every pile (see missingResourceKinds.ts), and any hero with a missing or broken look gets a new one (see missingHeroLooks.ts).
 * A map from before the open towns were kept gets them from its boss wins (see missingOpenTowns.ts).
 */
export const readSave = (text: string): GameState | null => {
  const filledIn = withOpenTowns(withEveryResourceKind(withEveryBuildingKind(withEveryTroopKind(parseJson(text)))))
  const data = withEveryHeroLook(filledIn)
  return isGameState(data) ? data : null
}

/** JSON.parse (reading tagged BigInts back, see bigintJson.ts) that gives null instead of throwing on bad text. */
const parseJson = (text: string): unknown => {
  try {
    return parseWithBigInts(text)
  } catch {
    return null
  }
}

/**
 * Checks that some loaded data has every field a GameState needs. It checks
 * the shape (a number here, a list there), not every value inside, so a
 * save from this version reads back but a broken file gives null.
 */
const isGameState = (data: unknown): data is GameState => {
  return (
    isRecord(data) &&
    data.version === SAVE_VERSION &&
    hasMoneyAndClock(data) &&
    hasWorldMap(data.map) &&
    (data.awayEarnings === null || isRecord(data.awayEarnings)) &&
    hasHeroesAndArmory(data) &&
    hasQuests(data) &&
    hasMail(data.mail) &&
    hasFights(data) &&
    hasPort(data.port)
  )
}

/** The money (a BigInt count of copper), the clock and the dice's seed. */
const hasMoneyAndClock = (data: SaveData): boolean => {
  return typeof data.copper === 'bigint' && typeof data.lastTickAt === 'number' && typeof data.seed === 'number'
}

/** The world map: its villages, convoys on the roads, supplies, its own clock, its boss wins and the open towns. */
const hasWorldMap = (map: unknown): boolean => {
  return (
    isRecord(map) &&
    Array.isArray(map.villages) &&
    Array.isArray(map.convoys) &&
    isRecord(map.supplies) &&
    typeof map.clock === 'number' &&
    typeof map.bossWins === 'number' &&
    Array.isArray(map.openTowns)
  )
}

/** The roster (with your own character's id, or null), the inn, the armory's stash, the spare amulets and the Bazaar's spare items. */
const hasHeroesAndArmory = (data: SaveData): boolean => {
  return (
    typeof data.nextAdventurerNumber === 'number' &&
    Array.isArray(data.adventurers) &&
    (data.playerHeroId === null || typeof data.playerHeroId === 'string') &&
    Array.isArray(data.recruits) &&
    typeof data.recruitsRefreshAt === 'number' &&
    Array.isArray(data.stash) &&
    Array.isArray(data.amuletStash) &&
    isRecord(data.itemStash)
  )
}

/** The quest board, the quest under way (or null) and the last quest's result (or null). */
const hasQuests = (data: SaveData): boolean => {
  return (
    Array.isArray(data.questOffers) &&
    typeof data.nextQuestNumber === 'number' &&
    (data.activeQuest === null || isRecord(data.activeQuest)) &&
    (data.questResult === null || isRecord(data.questResult))
  )
}

/** The inbox and its letters. */
const hasMail = (mail: unknown): boolean => {
  return isRecord(mail) && Array.isArray(mail.letters)
}

/** The port town: its ships, trade trips, naval fights, stockpile and its own clock. */
const hasPort = (port: unknown): boolean => {
  return (
    isRecord(port) &&
    Array.isArray(port.ships) &&
    Array.isArray(port.trips) &&
    Array.isArray(port.fights) &&
    Array.isArray(port.shipOrders) &&
    isRecord(port.stockpile) &&
    typeof port.clock === 'number'
  )
}

/** The fights waiting for the player, the next fight's number, the last fight's result (or null) and the troop upkeep owed. */
const hasFights = (data: SaveData): boolean => {
  const result = data.fightResult
  return (
    Array.isArray(data.fights) &&
    typeof data.nextFightNumber === 'number' &&
    (result === null || isRecord(result)) &&
    typeof data.upkeepOwed === 'number'
  )
}
