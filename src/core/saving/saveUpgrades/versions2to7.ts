/**
 * Save upgrades for versions 2 to 7: buildings, the inn, the armory and
 * temple, quests, grid battles and enemy AI (see ../saveUpgrades.ts for how
 * the steps run, one version at a time).
 */
import { startingBrain } from '../../../battle/ai/brain'
import { ENEMIES } from '../../../battle/enemies/enemies'
import { eachRecord, eachUnit, isRecord, numberOr, upgradeBattle, type SaveData } from '../saveData'

/** Version 2 added buildings and away earnings. Old saves own no buildings yet. */
export function upgradeToVersion2(data: SaveData): SaveData {
  return { ...data, version: 2, buildings: { mine: 0 }, awayEarnings: null }
}

/**
 * Version 3 added the inn. Old saves start with an empty roster, a seed
 * taken from their clock, and an inn that rolls its first recruits right away.
 */
export function upgradeToVersion3(data: SaveData): SaveData {
  const lastTickAt = numberOr(data.lastTickAt, 0)
  return {
    ...data,
    version: 3,
    // ">>> 0" makes it a whole 32-bit number, the kind of seed the dice use.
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
export function upgradeToVersion4(data: SaveData): SaveData {
  return {
    ...data,
    version: 4,
    stash: [],
    adventurers: eachRecord(data.adventurers, withArmoryFields),
    recruits: eachRecord(data.recruits, withArmoryFields),
  }
}

/** One saved adventurer with the version 4 fields added. */
function withArmoryFields(adventurer: SaveData): SaveData {
  return {
    ...adventurer,
    startingStats: adventurer.stats,
    gear: { weapon: null, armor: null },
    deity: null,
    blessingsBought: 0,
  }
}

/** Version 5 added quests. Old saves get an empty board, which the first tick fills. */
export function upgradeToVersion5(data: SaveData): SaveData {
  return { ...data, version: 5, questOffers: [], nextQuestNumber: 1, activeQuest: null, questResult: null }
}

/** Version 6 added grid battles. A quest under way in an old save is at an event stop, so it has no battle. */
export function upgradeToVersion6(data: SaveData): SaveData {
  const quest = data.activeQuest
  return { ...data, version: 6, activeQuest: isRecord(quest) ? { ...quest, battle: null } : quest }
}

/**
 * Version 7 added enemy AI. In a battle under way, each enemy gets the
 * brain its kind starts with (a boss gets the plain brute brain, since the
 * save doesn't say which villain it is), and adventurers get none.
 */
export function upgradeToVersion7(data: SaveData): SaveData {
  return upgradeBattle(data, 7, (battle) => eachUnit(battle, (unit) => ({ ...unit, ai: savedUnitBrain(unit) })))
}

/** The AI brain for a unit from an old save: none for adventurers, its kind's tags for enemies. */
function savedUnitBrain(unit: SaveData) {
  if (unit.side !== 'enemy') return null
  const kind = typeof unit.kind === 'string' ? ENEMIES[unit.kind] : undefined
  return startingBrain(kind?.tags ?? ['brute'])
}
