/**
 * Upgrading old saves: each save version added something, so an old save is
 * brought up to date one version at a time (1 to 2, 2 to 3, and so on) until
 * it matches SAVE_VERSION (see gameState.ts). Only saveFormat.ts uses this.
 *
 * A new save version needs one upgrade function here and one line in UPGRADES.
 */
import { startingBrain } from '../battle/ai/brain'
import { ENEMIES } from '../battle/enemies'
import { gearInfo, isGearId, meetsNeeds } from '../gear/gear'
import type { Adventurer } from '../heroes/adventurers'
import { emptySupplies } from '../map/resources'
import { emptyTally, newWorldMap } from '../map/worldMap'
import { SeededDice } from './random'
import { MAIL_SEED_MIX } from './gameState'
import { newInbox } from '../mail/inbox'

/** A save as plain data, before it's checked to be a GameState. */
type SaveData = Record<string, unknown>

/**
 * Each upgrade turns a save of one version into the next. The key is the
 * version it upgrades from, so a new version adds one line here.
 */
const UPGRADES: Record<number, (data: SaveData) => SaveData> = {
  1: upgradeToVersion2,
  2: upgradeToVersion3,
  3: upgradeToVersion4,
  4: upgradeToVersion5,
  5: upgradeToVersion6,
  6: upgradeToVersion7,
  7: upgradeToVersion8,
  8: upgradeToVersion9,
  9: upgradeToVersion10,
  10: upgradeToVersion11,
  11: upgradeToVersion12,
  12: upgradeToVersion13,
  13: upgradeToVersion14,
  14: upgradeToVersion15,
  15: upgradeToVersion16,
  16: upgradeToVersion17,
  17: upgradeToVersion18,
  18: upgradeToVersion19,
  19: upgradeToVersion20,
  20: upgradeToVersion21,
  21: upgradeToVersion22,
  22: upgradeToVersion23,
  23: upgradeToVersion24,
  24: upgradeToVersion25,
  25: upgradeToVersion26,
  26: upgradeToVersion27,
}

/** If the data is an older save, fills in what newer versions added, one version at a time. Anything else passes through. */
export function upgradeOldSave(data: unknown): unknown {
  let upgraded = data
  while (isRecord(upgraded) && typeof upgraded.version === 'number' && UPGRADES[upgraded.version]) {
    upgraded = UPGRADES[upgraded.version](upgraded)
  }
  return upgraded
}

/** Version 2 added buildings and away earnings. Old saves own no buildings yet. */
function upgradeToVersion2(data: SaveData): SaveData {
  return { ...data, version: 2, buildings: { mine: 0 }, awayEarnings: null }
}

/** Version 5 added quests. Old saves get an empty board, which the first tick fills. */
function upgradeToVersion5(data: SaveData): SaveData {
  return { ...data, version: 5, questOffers: [], nextQuestNumber: 1, activeQuest: null, questResult: null }
}

/** Version 6 added grid battles. A quest under way in an old save is at an event stop, so it has no battle. */
function upgradeToVersion6(data: SaveData): SaveData {
  const quest = data.activeQuest
  return { ...data, version: 6, activeQuest: isRecord(quest) ? { ...quest, battle: null } : quest }
}

/**
 * Version 3 added the inn. Old saves start with an empty roster, a seed
 * taken from their clock, and an inn that rolls its first recruits right away.
 */
function upgradeToVersion3(data: SaveData): SaveData {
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
function upgradeToVersion4(data: SaveData): SaveData {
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
function upgradeToVersion7(data: SaveData): SaveData {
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
function upgradeToVersion8(data: SaveData): SaveData {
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
function upgradeToVersion9(data: SaveData): SaveData {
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
function upgradeToVersion10(data: SaveData): SaveData {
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
function upgradeToVersion11(data: SaveData): SaveData {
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
function upgradeToVersion12(data: SaveData): SaveData {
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
function upgradeToVersion13(data: SaveData): SaveData {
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
function upgradeToVersion14(data: SaveData): SaveData {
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
function upgradeToVersion15(data: SaveData): SaveData {
  const quest = data.activeQuest
  const battle = isRecord(quest) && isRecord(quest.battle) ? quest.battle : null
  if (!battle || !Array.isArray(battle.units)) return { ...data, version: 15 }
  const units = battle.units.map((unit) => (isRecord(unit) ? { ...unit, barrierTurns: 0 } : unit))
  return { ...data, version: 15, activeQuest: { ...(quest as Record<string, unknown>), battle: { ...battle, units } } }
}

/** Version 16 added the stable. Every village starts with none. */
function upgradeToVersion16(data: SaveData): SaveData {
  const map = data.map
  if (!isRecord(map) || !Array.isArray(map.villages)) return { ...data, version: 16 }
  const villages = map.villages.map((village) =>
    isRecord(village) && isRecord(village.buildings) ? { ...village, buildings: { ...village.buildings, stable: 0 } } : village,
  )
  return { ...data, version: 16, map: { ...map, villages } }
}

/** Version 17 added fight scenes. A battle under way starts with none. */
function upgradeToVersion17(data: SaveData): SaveData {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.battle)) return { ...data, version: 17 }
  return { ...data, version: 17, activeQuest: { ...quest, battle: { ...quest.battle, scenes: [], nextSceneId: 1 } } }
}

/** Version 18 changed fight scenes to show spells and abilities too. A battle under way drops the old ones (they were already shown). */
function upgradeToVersion18(data: SaveData): SaveData {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.battle)) return { ...data, version: 18 }
  return { ...data, version: 18, activeQuest: { ...quest, battle: { ...quest.battle, scenes: [] } } }
}

/**
 * Version 19 made the secondary slot take only secondary weapons (like the parrying knife).
 * A main weapon an adventurer carried as their secondary goes back to the stash.
 */
function upgradeToVersion19(data: SaveData): SaveData {
  const returned: unknown[] = []
  const adventurers = Array.isArray(data.adventurers)
    ? data.adventurers.map((adventurer) => {
        if (!isRecord(adventurer) || !isRecord(adventurer.gear)) return adventurer
        const carried = adventurer.gear.secondary
        if (typeof carried !== 'string' || (isGearId(carried) && gearInfo(carried).slot === 'secondary')) return adventurer
        returned.push(carried)
        return { ...adventurer, gear: { ...adventurer.gear, secondary: null } }
      })
    : data.adventurers
  const stash = Array.isArray(data.stash) ? [...data.stash, ...returned] : data.stash
  return { ...data, version: 19, adventurers, stash }
}

/** Version 20: the map starts counting convoys and raids, and an old-style away notice (copper only) is dropped. */
function upgradeToVersion20(data: SaveData): SaveData {
  const map = isRecord(data.map) ? { ...data.map, tally: emptyTally() } : data.map
  return { ...data, version: 20, map, awayEarnings: null }
}

/** Version 21 added the Haste and Ice Wall spells. In a battle under way, nobody is hasted and there's no ice. */
function upgradeToVersion21(data: SaveData): SaveData {
  const quest = data.activeQuest
  const battle = isRecord(quest) && isRecord(quest.battle) ? quest.battle : null
  if (!battle) return { ...data, version: 21 }
  const units = Array.isArray(battle.units) ? battle.units.map((unit) => (isRecord(unit) ? { ...unit, hasteTurns: 0 } : unit)) : battle.units
  return { ...data, version: 21, activeQuest: { ...(quest as Record<string, unknown>), battle: { ...battle, units, ice: [] } } }
}

/** Version 22 added forests to battle maps. A battle under way in an old save has none. */
function upgradeToVersion22(data: SaveData): SaveData {
  const quest = data.activeQuest
  const battle = isRecord(quest) && isRecord(quest.battle) ? quest.battle : null
  if (!battle || !isRecord(battle.map)) return { ...data, version: 22 }
  return { ...data, version: 22, activeQuest: { ...(quest as Record<string, unknown>), battle: { ...battle, map: { ...battle.map, forests: [] } } } }
}

/** Version 23 added village moods (festivals, sicknesses, grateful villages). Every village starts in none. */
function upgradeToVersion23(data: SaveData): SaveData {
  const map = data.map
  if (!isRecord(map) || !Array.isArray(map.villages)) return { ...data, version: 23 }
  const villages = map.villages.map((village) => (isRecord(village) ? { ...village, mood: null } : village))
  const questResult = isRecord(data.questResult) ? { ...data.questResult, helpedVillage: null } : data.questResult
  return { ...data, version: 23, map: { ...map, villages }, questResult }
}

/** Version 24 added bandit camps. No road has one yet, and no quest offered or under way clears one. */
function upgradeToVersion24(data: SaveData): SaveData {
  const map = data.map
  const villages = isRecord(map) && Array.isArray(map.villages) ? map.villages.map((village) => (isRecord(village) ? { ...village, banditCamp: false } : village)) : null
  const questOffers = Array.isArray(data.questOffers) ? data.questOffers.map((offer) => (isRecord(offer) ? { ...offer, clearsCamp: null } : offer)) : data.questOffers
  const activeQuest = isRecord(data.activeQuest) ? { ...data.activeQuest, clearsCamp: null } : data.activeQuest
  const questResult = isRecord(data.questResult) ? { ...data.questResult, clearedCamp: null } : data.questResult
  return { ...data, version: 24, map: villages ? { ...(map as Record<string, unknown>), villages } : map, questOffers, activeQuest, questResult }
}

/** Version 25 added setup and aftermath lines to events. The stop under way has none. */
function upgradeToVersion25(data: SaveData): SaveData {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.event)) return { ...data, version: 25 }
  const event = quest.event
  const setup = typeof event.setup === 'string' ? event.setup : ''
  const aftermath = typeof event.aftermath === 'string' ? event.aftermath : ''
  return { ...data, version: 25, activeQuest: { ...quest, event: { ...event, setup, aftermath } } }
}

/**
 * Version 26 added mail. Old saves get an empty inbox whose clock starts at
 * the last tick (so no mail piles up for time before mail existed), and a
 * mail seed mixed from the game's seed, the same way a new game makes one.
 */
function upgradeToVersion26(data: SaveData): SaveData {
  const lastTickAt = typeof data.lastTickAt === 'number' ? data.lastTickAt : 0
  const seed = typeof data.seed === 'number' ? data.seed : lastTickAt
  return { ...data, version: 26, mail: newInbox(lastTickAt, seed ^ MAIL_SEED_MIX) }
}

/**
 * Version 27 added next-battle buffs and tougher or weaker enemies from quest
 * events. A quest under way has none of them yet.
 */
function upgradeToVersion27(data: SaveData): SaveData {
  const quest = data.activeQuest
  if (!isRecord(quest) || !isRecord(quest.nextFight)) return { ...data, version: 27 }
  const nextFight = { ...quest.nextFight, enemyHp: 0, enemyAttack: 0, buffs: {} }
  return { ...data, version: 27, activeQuest: { ...quest, nextFight } }
}

/** A quest under way from before supplies, given none (and so is its battle, whose units use no ammo). */
function withNoSupplies(quest: unknown): unknown {
  if (!isRecord(quest)) return quest
  const battle = isRecord(quest.battle) ? quest.battle : null
  const units = battle && Array.isArray(battle.units) ? battle.units.map((unit) => (isRecord(unit) ? { ...unit, ammo: null } : unit)) : null
  return { ...quest, supplies: emptySupplies(), battle: battle ? { ...battle, units, supplies: emptySupplies() } : quest.battle }
}

/** True for a plain object like { version: 1 } (not null, not a number or text). */
export function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null
}

