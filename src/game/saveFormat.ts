/**
 * Turning a game state into text to save, and back again.
 * Where the text is stored (the browser now, an account later) is up to the caller.
 *
 * Old saves are upgraded step by step: a version 1 save becomes version 2,
 * then version 3, and so on, until it matches the current SAVE_VERSION.
 */
import { startingBrain } from './ai/brain'
import { ENEMIES } from './battle/enemies'
import { noBuildings } from './buildings'
import { SAVE_VERSION, type GameState } from './gameState'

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

/** If the data is an older save, fills in what newer versions added. Anything else passes through. */
function upgradeOldSave(data: unknown): unknown {
  let upgraded = data
  if (isRecord(upgraded) && upgraded.version === 1) {
    // Version 2 added buildings and away earnings. Old saves own no buildings yet.
    upgraded = { ...upgraded, version: 2, buildings: noBuildings(), awayEarnings: null }
  }
  if (isRecord(upgraded) && upgraded.version === 2) {
    upgraded = upgradeToVersion3(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 3) {
    upgraded = upgradeToVersion4(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 4) {
    // Version 5 added quests. Old saves get an empty board, which the first tick fills.
    upgraded = { ...upgraded, version: 5, questOffers: [], nextQuestNumber: 1, activeQuest: null, questResult: null }
  }
  if (isRecord(upgraded) && upgraded.version === 5) {
    // Version 6 added grid battles. A quest under way in an old save is at an event stop, so it has no battle.
    const quest = upgraded.activeQuest
    upgraded = { ...upgraded, version: 6, activeQuest: isRecord(quest) ? { ...quest, battle: null } : quest }
  }
  if (isRecord(upgraded) && upgraded.version === 6) {
    upgraded = upgradeToVersion7(upgraded)
  }
  return upgraded
}

/**
 * Version 3 added the inn. Old saves start with an empty roster, a seed
 * taken from their clock, and an inn that rolls its first recruits right away.
 */
function upgradeToVersion3(data: Record<string, unknown>): Record<string, unknown> {
  const lastTickAt = typeof data.lastTickAt === 'number' ? data.lastTickAt : 0
  return {
    ...data,
    version: 3,
    seed: lastTickAt >>> 0,
    nextAdventurerNumber: 1,
    adventurers: [],
    recruits: [],
    recruitsRefreshAt: lastTickAt,
  }
}

/**
 * Version 4 added the armory and temple. Old saves get an empty stash, and every
 * adventurer (hired or at the inn) gets empty gear slots, no deity, and their
 * current stats as their starting stats.
 */
function upgradeToVersion4(data: Record<string, unknown>): Record<string, unknown> {
  return {
    ...data,
    version: 4,
    stash: [],
    adventurers: upgradeAdventurers(data.adventurers),
    recruits: upgradeAdventurers(data.recruits),
  }
}

/** Adds the version 4 fields to each adventurer in a saved list. */
function upgradeAdventurers(list: unknown): unknown {
  if (!Array.isArray(list)) return list
  return list.map((adventurer) =>
    isRecord(adventurer)
      ? {
          ...adventurer,
          startingStats: adventurer.stats,
          gear: { weapon: null, armor: null },
          deity: null,
          blessingsBought: 0,
        }
      : adventurer,
  )
}

/**
 * Version 7 added enemy AI. In a battle under way, each enemy gets the
 * brain its kind starts with (a boss gets the plain brute brain, since the
 * save doesn't say which villain it is), and adventurers get none.
 */
function upgradeToVersion7(data: Record<string, unknown>): Record<string, unknown> {
  const quest = data.activeQuest
  const battle = isRecord(quest) ? quest.battle : null
  if (!isRecord(quest) || !isRecord(battle) || !Array.isArray(battle.units)) return { ...data, version: 7 }
  const units = battle.units.map((unit) => (isRecord(unit) ? { ...unit, ai: savedUnitBrain(unit) } : unit))
  return { ...data, version: 7, activeQuest: { ...quest, battle: { ...battle, units } } }
}

/** The AI brain for a unit from an old save: none for adventurers, its kind's tags for enemies. */
function savedUnitBrain(unit: Record<string, unknown>) {
  if (unit.side !== 'enemy') return null
  const kind = typeof unit.kind === 'string' ? ENEMIES[unit.kind] : undefined
  return startingBrain(kind?.tags ?? ['brute'])
}

/** True for a plain object like { version: 1 } (not null, not a number or text). */
function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null
}

/** Checks that some loaded data has every field a GameState needs. */
function isGameState(data: unknown): data is GameState {
  if (!isRecord(data)) return false
  return (
    data.version === SAVE_VERSION &&
    typeof data.copper === 'number' &&
    typeof data.lastTickAt === 'number' &&
    isRecord(data.buildings) &&
    typeof data.buildings.mine === 'number' &&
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
    (data.questResult === null || isRecord(data.questResult))
  )
}
