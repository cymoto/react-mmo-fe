/**
 * Turning a game state into text to save, and back again.
 * Where the text is stored (the browser now, an account later) is up to the caller.
 *
 * Old saves are upgraded step by step: a version 1 save becomes version 2,
 * then version 3, and so on, until it matches the current SAVE_VERSION.
 */
import { startingBrain } from '../battle/ai/brain'
import { ENEMIES } from '../battle/enemies'
import { isGearId, meetsNeeds } from '../gear/gear'
import type { Adventurer } from '../heroes/adventurers'
import { SAVE_VERSION, type GameState } from './gameState'
import { emptySupplies } from '../map/resources'
import { newWorldMap } from '../map/worldMap'
import { SeededDice } from './random'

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
    upgraded = { ...upgraded, version: 2, buildings: { mine: 0 }, awayEarnings: null }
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
  if (isRecord(upgraded) && upgraded.version === 7) {
    upgraded = upgradeToVersion8(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 8) {
    upgraded = upgradeToVersion9(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 9) {
    upgraded = upgradeToVersion10(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 10) {
    upgraded = upgradeToVersion11(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 11) {
    upgraded = upgradeToVersion12(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 12) {
    upgraded = upgradeToVersion13(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 13) {
    upgraded = upgradeToVersion14(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 14) {
    upgraded = upgradeToVersion15(upgraded)
  }
  if (isRecord(upgraded) && upgraded.version === 15) {
    upgraded = upgradeToVersion16(upgraded)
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

/**
 * Version 8 added learned spells, armor weights and parrying.
 * - Spells used to come free (Firebolt from Intelligence 3, a miracle from a
 *   deity), so each adventurer learns what they could already cast.
 * - Gear whose new needs they don't meet (leather armor now needs Strength) goes back to the stash.
 * - A battle under way gets no parry waiting, and its units learn the new
 *   fields; the old Sunlight becomes Heal, and Moonbeam is gone.
 */
function upgradeToVersion8(data: Record<string, unknown>): Record<string, unknown> {
  const stash: unknown[] = Array.isArray(data.stash) ? [...data.stash] : []
  const adventurers = upgradeSpellsAndGear(data.adventurers, stash, true)
  // Recruits never cast anything, so they arrive knowing nothing.
  const recruits = upgradeSpellsAndGear(data.recruits, stash, false)
  return { ...data, version: 8, adventurers, recruits, stash, activeQuest: upgradeBattleToVersion8(data.activeQuest) }
}

/**
 * Gives each saved adventurer their learned spells (what they could cast, if
 * `keepCasting`, or none) and takes off gear they can't use, into `stash`.
 */
function upgradeSpellsAndGear(list: unknown, stash: unknown[], keepCasting: boolean): unknown {
  if (!Array.isArray(list)) return list
  return list.map((adventurer) => {
    if (!isRecord(adventurer) || !isRecord(adventurer.stats) || !isRecord(adventurer.gear)) return adventurer
    const spells = keepCasting ? spellsTheyCouldCast(adventurer) : []
    const withSpells = { ...adventurer, spells } as unknown as Adventurer
    const gear = { ...withSpells.gear }
    for (const slot of ['weapon', 'armor'] as const) {
      const item = gear[slot]
      if (item && isGearId(item) && !meetsNeeds(withSpells, item)) {
        stash.push(item)
        gear[slot] = null
      }
    }
    return { ...withSpells, gear }
  })
}

/** What a version 7 adventurer could cast: Firebolt with Intelligence 3, and a miracle (now Heal) with a deity. */
function spellsTheyCouldCast(adventurer: Record<string, unknown>): string[] {
  const stats = adventurer.stats as Record<string, number>
  const spells: string[] = []
  if (stats.intelligence >= 3) spells.push('firebolt')
  if (adventurer.deity) spells.push('heal')
  return spells
}

/** A battle under way in a version 7 save: no parry waiting, and units with the new fields. */
function upgradeBattleToVersion8(quest: unknown): unknown {
  if (!isRecord(quest) || !isRecord(quest.battle) || !Array.isArray(quest.battle.units)) return quest
  const units = quest.battle.units.map((unit) =>
    isRecord(unit)
      ? {
          ...unit,
          spells: Array.isArray(unit.spells) ? renamedSpells(unit.spells) : [],
          canParry: false,
          cantMoveAndShoot: false,
        }
      : unit,
  )
  return { ...quest, battle: { ...quest.battle, units, parry: null } }
}

/** Sunlight is now Heal, and Moonbeam is gone. */
function renamedSpells(spells: unknown[]): unknown[] {
  return spells.map((spell) => (spell === 'sunlight' ? 'heal' : spell)).filter((spell) => spell !== 'moonbeam')
}

/**
 * Version 9 took Charisma out (for now). Every adventurer and recruit loses
 * the stat, and any points that were bought and put into Charisma come back
 * as points to spend somewhere else.
 */
function upgradeToVersion9(data: Record<string, unknown>): Record<string, unknown> {
  return { ...data, version: 9, adventurers: withoutCharisma(data.adventurers), recruits: withoutCharisma(data.recruits) }
}

/** Takes Charisma off each adventurer in a saved list, refunding points they had put into it. */
function withoutCharisma(list: unknown): unknown {
  if (!Array.isArray(list)) return list
  return list.map((adventurer) => {
    if (!isRecord(adventurer) || !isRecord(adventurer.stats) || !isRecord(adventurer.startingStats)) return adventurer
    const { charisma: now = 0, ...stats } = adventurer.stats as Record<string, number>
    const { charisma: hiredWith = 0, ...startingStats } = adventurer.startingStats as Record<string, number>
    const refund = Math.max(0, now - hiredWith)
    const points = typeof adventurer.attributePoints === 'number' ? adventurer.attributePoints : 0
    return { ...adventurer, stats, startingStats, attributePoints: points + refund }
  })
}

/**
 * Version 10 renamed the rifle to the musket. Its id changes everywhere a
 * save can hold an item: the stash, what each adventurer and recruit wears,
 * and the loot of the last quest.
 */
function upgradeToVersion10(data: Record<string, unknown>): Record<string, unknown> {
  const result = data.questResult
  return {
    ...data,
    version: 10,
    stash: Array.isArray(data.stash) ? data.stash.map(renamedItem) : data.stash,
    adventurers: withRenamedGear(data.adventurers),
    recruits: withRenamedGear(data.recruits),
    questResult: isRecord(result) ? { ...result, loot: renamedItem(result.loot) } : result,
  }
}

/** "rifle" becomes "musket"; every other item stays as it is. */
function renamedItem(item: unknown): unknown {
  return item === 'rifle' ? 'musket' : item
}

/** Each adventurer in a saved list with the rifle in their weapon slot renamed. */
function withRenamedGear(list: unknown): unknown {
  if (!Array.isArray(list)) return list
  return list.map((adventurer) =>
    isRecord(adventurer) && isRecord(adventurer.gear)
      ? { ...adventurer, gear: { ...adventurer.gear, weapon: renamedItem(adventurer.gear.weapon) } }
      : adventurer,
  )
}

/** Version 11 added lakes to battle maps. A battle under way in an old save has none. */
function upgradeToVersion11(data: Record<string, unknown>): Record<string, unknown> {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.battle) || !isRecord(quest.battle.map)) return { ...data, version: 11 }
  const battle = { ...quest.battle, map: { ...quest.battle.map, lakes: [] } }
  return { ...data, version: 11, activeQuest: { ...quest, battle } }
}

/**
 * Version 12 added the mortar's rules to battle units: the closest they can
 * hit, whether shots arc over mountains, and whether they can dodge. Units in
 * a battle under way get the normal values.
 */
function upgradeToVersion12(data: Record<string, unknown>): Record<string, unknown> {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.battle) || !Array.isArray(quest.battle.units)) return { ...data, version: 12 }
  const units = quest.battle.units.map((unit) => (isRecord(unit) ? { ...unit, minAttackRange: 1, arcs: false, noDodge: false } : unit))
  return { ...data, version: 12, activeQuest: { ...quest, battle: { ...quest.battle, units } } }
}

/**
 * Version 13 swapped the village's Mines for the world map. The map gets
 * five freshly named villages, and the Mines the player owned become copper
 * mines in the first village, so no income is lost. A quest under way gets
 * no supplies, and a battle under way gets none either (its units use no ammo).
 */
function upgradeToVersion13(data: Record<string, unknown>): Record<string, unknown> {
  const { buildings, ...rest } = data
  const seed = typeof data.seed === 'number' ? data.seed : 0
  const clock = typeof data.lastTickAt === 'number' ? data.lastTickAt : 0
  const map = newWorldMap(new SeededDice(seed ^ 0x5eed), clock)
  const mines = isRecord(buildings) && typeof buildings.mine === 'number' ? buildings.mine : 0
  const [first, ...others] = map.villages
  const villages = [{ ...first, buildings: { ...first.buildings, copperMine: mines } }, ...others]
  return { ...rest, version: 13, map: { ...map, villages }, activeQuest: withNoSupplies(data.activeQuest) }
}

/**
 * Version 14 added the secondary weapon slot, and enemy abilities. Every
 * adventurer gets an empty secondary slot. In a battle under way, each
 * adventurer holds their main weapon with no spare, and each enemy gets the
 * ability its kind has now.
 */
function upgradeToVersion14(data: Record<string, unknown>): Record<string, unknown> {
  const withSlot = (list: unknown) => (Array.isArray(list) ? list.map((a) => (isRecord(a) && isRecord(a.gear) ? { ...a, gear: { ...a.gear, secondary: null } } : a)) : list)
  const adventurers = withSlot(data.adventurers)
  const weaponOf = (id: unknown) => {
    const found = Array.isArray(adventurers) ? adventurers.find((a) => isRecord(a) && a.id === id) : undefined
    return isRecord(found) && isRecord(found.gear) ? (found.gear.weapon ?? null) : null
  }
  const quest = data.activeQuest
  const battle = isRecord(quest) && isRecord(quest.battle) ? quest.battle : null
  const units =
    battle && Array.isArray(battle.units)
      ? battle.units.map((unit) => {
          if (!isRecord(unit)) return unit
          const ability = unit.side === 'enemy' && typeof unit.kind === 'string' ? (ENEMIES[unit.kind]?.ability ?? null) : null
          return { ...unit, weapon: unit.side === 'party' ? weaponOf(unit.id) : null, spareWeapon: null, ability }
        })
      : null
  const activeQuest = battle && isRecord(quest) ? { ...quest, battle: { ...battle, units } } : quest
  return { ...data, version: 14, adventurers, recruits: withSlot(data.recruits), activeQuest }
}

/** Version 15 added the Barrier miracle. In a battle under way, nobody has a Barrier up yet. */
function upgradeToVersion15(data: Record<string, unknown>): Record<string, unknown> {
  const quest = data.activeQuest
  const battle = isRecord(quest) && isRecord(quest.battle) ? quest.battle : null
  if (!battle || !Array.isArray(battle.units)) return { ...data, version: 15 }
  const units = battle.units.map((unit) => (isRecord(unit) ? { ...unit, barrierTurns: 0 } : unit))
  return { ...data, version: 15, activeQuest: { ...(quest as Record<string, unknown>), battle: { ...battle, units } } }
}

/** Version 16 added the stable. Every village starts with none. */
function upgradeToVersion16(data: Record<string, unknown>): Record<string, unknown> {
  const map = data.map
  if (!isRecord(map) || !Array.isArray(map.villages)) return { ...data, version: 16 }
  const villages = map.villages.map((village) =>
    isRecord(village) && isRecord(village.buildings) ? { ...village, buildings: { ...village.buildings, stable: 0 } } : village,
  )
  return { ...data, version: 16, map: { ...map, villages } }
}

/** A quest under way from before supplies, given none (and so is its battle, whose units use no ammo). */
function withNoSupplies(quest: unknown): unknown {
  if (!isRecord(quest)) return quest
  const battle = isRecord(quest.battle) ? quest.battle : null
  const units = battle && Array.isArray(battle.units) ? battle.units.map((unit) => (isRecord(unit) ? { ...unit, ammo: null } : unit)) : null
  return { ...quest, supplies: emptySupplies(), battle: battle ? { ...battle, units, supplies: emptySupplies() } : quest.battle }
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
    (data.questResult === null || isRecord(data.questResult))
  )
}
