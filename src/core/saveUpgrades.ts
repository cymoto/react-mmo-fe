/**
 * Upgrading old saves: each save version added something, so an old save is
 * brought up to date one version at a time (1 to 2, 2 to 3, and so on) until
 * it matches SAVE_VERSION (see gameState.ts). Only saveFormat.ts uses this.
 *
 * A new save version needs one upgrade function here and one line in UPGRADES.
 *
 * Old saves are plain JSON that may be missing parts or hold odd values, so
 * every upgrade checks a part before changing it and leaves anything it
 * doesn't understand as it was (the checking helpers are in saveData.ts).
 * Never change what an old upgrade does: saves of every version are still
 * out there, and they must keep upgrading the same way.
 */
import { startingBrain } from '../battle/ai/brain'
import { ENEMIES } from '../battle/enemies'
import { gearInfo, isGearId, meetsNeeds } from '../gear/gear'
import type { Adventurer } from '../heroes/adventurers'
import { emptySupplies } from '../map/resources'
import { emptyTally, newWorldMap } from '../map/worldMap'
import { newInbox } from '../mail/inbox'
import { SeededDice } from './random'
import { MAIL_SEED_MIX, MAP_SEED_MIX } from './gameState'
import { DEFAULT_CHALLENGE_RATING } from '../config/challengeRating'
import { noTroops } from '../config/troops'
import {
  eachRecord,
  eachUnit,
  eachVillage,
  hasVillageList,
  isRecord,
  numberOr,
  upgradeBattle,
  withBattle,
  withBattleMap,
  type SaveData,
} from './saveData'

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
  27: upgradeToVersion28,
  28: upgradeToVersion29,
  29: upgradeToVersion30,
}

/** If the data is an older save, fills in what newer versions added, one version at a time. Anything else passes through. */
export function upgradeOldSave(data: unknown): unknown {
  let upgraded = data
  while (hasUpgradeFrom(upgraded)) {
    upgraded = UPGRADES[upgraded.version](upgraded)
  }
  return upgraded
}

/** True when the data is a save whose version has an upgrade to the next one. */
function hasUpgradeFrom(data: unknown): data is SaveData & { version: number } {
  return isRecord(data) && typeof data.version === 'number' && UPGRADES[data.version] !== undefined
}

// --- Versions 2 to 7: buildings, the inn, the armory, quests, battles and enemy AI ---

/** Version 2 added buildings and away earnings. Old saves own no buildings yet. */
function upgradeToVersion2(data: SaveData): SaveData {
  return { ...data, version: 2, buildings: { mine: 0 }, awayEarnings: null }
}

/**
 * Version 3 added the inn. Old saves start with an empty roster, a seed
 * taken from their clock, and an inn that rolls its first recruits right away.
 */
function upgradeToVersion3(data: SaveData): SaveData {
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
function upgradeToVersion4(data: SaveData): SaveData {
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
function upgradeToVersion5(data: SaveData): SaveData {
  return { ...data, version: 5, questOffers: [], nextQuestNumber: 1, activeQuest: null, questResult: null }
}

/** Version 6 added grid battles. A quest under way in an old save is at an event stop, so it has no battle. */
function upgradeToVersion6(data: SaveData): SaveData {
  const quest = data.activeQuest
  return { ...data, version: 6, activeQuest: isRecord(quest) ? { ...quest, battle: null } : quest }
}

/**
 * Version 7 added enemy AI. In a battle under way, each enemy gets the
 * brain its kind starts with (a boss gets the plain brute brain, since the
 * save doesn't say which villain it is), and adventurers get none.
 */
function upgradeToVersion7(data: SaveData): SaveData {
  return upgradeBattle(data, 7, (battle) => eachUnit(battle, (unit) => ({ ...unit, ai: savedUnitBrain(unit) })))
}

/** The AI brain for a unit from an old save: none for adventurers, its kind's tags for enemies. */
function savedUnitBrain(unit: SaveData) {
  if (unit.side !== 'enemy') return null
  const kind = typeof unit.kind === 'string' ? ENEMIES[unit.kind] : undefined
  return startingBrain(kind?.tags ?? ['brute'])
}

// --- Version 8: learned spells, armor weights and parrying ---

/**
 * Version 8 added learned spells, armor weights and parrying.
 * - Spells used to come free (Firebolt from Intelligence 3, a miracle from a
 *   deity), so each adventurer learns what they could already cast.
 * - Gear whose new needs they don't meet (leather armor now needs Strength) goes back to the stash.
 * - A battle under way gets no parry waiting, and its units learn the new
 *   fields; the old Sunlight becomes Heal, and Moonbeam is gone.
 */
function upgradeToVersion8(data: SaveData): SaveData {
  // Gear taken off below is added to this copy of the stash.
  const stash: unknown[] = Array.isArray(data.stash) ? [...data.stash] : []
  const adventurers = eachRecord(data.adventurers, (adventurer) => withLearnedSpells(adventurer, stash, true))
  // Recruits never cast anything, so they arrive knowing nothing.
  const recruits = eachRecord(data.recruits, (adventurer) => withLearnedSpells(adventurer, stash, false))
  return { ...data, version: 8, adventurers, recruits, stash, activeQuest: withVersion8Battle(data.activeQuest) }
}

/**
 * One saved adventurer with their learned spells (what they could cast, if
 * `keepCasting`, or none), and with gear they can't use any more taken off
 * and pushed onto `stash`.
 */
function withLearnedSpells(adventurer: SaveData, stash: unknown[], keepCasting: boolean): SaveData {
  if (!isRecord(adventurer.stats) || !isRecord(adventurer.gear)) return adventurer
  const spells = keepCasting ? spellsTheyCouldCast(adventurer) : []
  const withSpells = { ...adventurer, spells } as unknown as Adventurer
  return { ...withSpells, gear: gearTheyCanStillUse(withSpells, stash) }
}

/** The adventurer's gear with any weapon or armor whose needs they no longer meet moved onto `stash`. */
function gearTheyCanStillUse(adventurer: Adventurer, stash: unknown[]): Adventurer['gear'] {
  const gear = { ...adventurer.gear }
  for (const slot of ['weapon', 'armor'] as const) {
    const item = gear[slot]
    if (item && isGearId(item) && !meetsNeeds(adventurer, item)) {
      stash.push(item)
      gear[slot] = null
    }
  }
  return gear
}

/** What a version 7 adventurer could cast: Firebolt with Intelligence 3, and a miracle (now Heal) with a deity. */
function spellsTheyCouldCast(adventurer: SaveData): string[] {
  const stats = adventurer.stats as Record<string, number>
  const spells: string[] = []
  if (stats.intelligence >= 3) spells.push('firebolt')
  if (adventurer.deity) spells.push('heal')
  return spells
}

/** A battle under way in a version 7 save: no parry waiting, and units with the new fields. */
function withVersion8Battle(quest: unknown): unknown {
  return withBattle(quest, (battle) => {
    // A battle with no list of units is left exactly as it was (it gets no parry field either).
    if (!Array.isArray(battle.units)) return battle
    return { ...eachUnit(battle, withVersion8UnitFields), parry: null }
  })
}

/** One battle unit with its spells renamed, and the new parry and musket rules switched off. */
function withVersion8UnitFields(unit: SaveData): SaveData {
  return {
    ...unit,
    spells: Array.isArray(unit.spells) ? renamedSpells(unit.spells) : [],
    canParry: false,
    cantMoveAndShoot: false,
  }
}

/** Sunlight is now Heal, and Moonbeam is gone. */
function renamedSpells(spells: unknown[]): unknown[] {
  return spells.map((spell) => (spell === 'sunlight' ? 'heal' : spell)).filter((spell) => spell !== 'moonbeam')
}

// --- Versions 9 to 12: no more Charisma, the musket, lakes and the mortar ---

/**
 * Version 9 took Charisma out (for now). Every adventurer and recruit loses
 * the stat, and any points that were bought and put into Charisma come back
 * as points to spend somewhere else.
 */
function upgradeToVersion9(data: SaveData): SaveData {
  return {
    ...data,
    version: 9,
    adventurers: eachRecord(data.adventurers, withoutCharisma),
    recruits: eachRecord(data.recruits, withoutCharisma),
  }
}

/** One saved adventurer with Charisma taken off, and the points they had put into it refunded. */
function withoutCharisma(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.stats) || !isRecord(adventurer.startingStats)) return adventurer
  const { charisma: charismaNow = 0, ...stats } = adventurer.stats as Record<string, number>
  const { charisma: charismaWhenHired = 0, ...startingStats } = adventurer.startingStats as Record<string, number>
  const refund = Math.max(0, charismaNow - charismaWhenHired)
  const points = numberOr(adventurer.attributePoints, 0)
  return { ...adventurer, stats, startingStats, attributePoints: points + refund }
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
    adventurers: eachRecord(data.adventurers, withRenamedWeapon),
    recruits: eachRecord(data.recruits, withRenamedWeapon),
    questResult: isRecord(result) ? { ...result, loot: renamedItem(result.loot) } : result,
  }
}

/** "rifle" becomes "musket"; every other item stays as it is. */
function renamedItem(item: unknown): unknown {
  return item === 'rifle' ? 'musket' : item
}

/** One saved adventurer with a rifle in their weapon slot renamed. */
function withRenamedWeapon(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  return { ...adventurer, gear: { ...adventurer.gear, weapon: renamedItem(adventurer.gear.weapon) } }
}

/** Version 11 added lakes to battle maps. A battle under way in an old save has none. */
function upgradeToVersion11(data: SaveData): SaveData {
  return upgradeBattle(data, 11, (battle) => withBattleMap(battle, (map) => ({ ...map, lakes: [] })))
}

/**
 * Version 12 added the mortar's rules to battle units: the closest they can
 * hit, whether shots arc over mountains, and whether they can dodge. Units in
 * a battle under way get the normal values.
 */
function upgradeToVersion12(data: SaveData): SaveData {
  return upgradeBattle(data, 12, (battle) => eachUnit(battle, (unit) => ({ ...unit, minAttackRange: 1, arcs: false, noDodge: false })))
}

// --- Versions 13 and 14: the world map, supplies, the secondary slot and enemy abilities ---

/**
 * Version 13 swapped the village's Mines for the world map. The map gets
 * five freshly named villages, and the Mines the player owned become copper
 * mines in the first village, so no income is lost. A quest under way gets
 * no supplies, and a battle under way gets none either (its units use no ammo).
 */
function upgradeToVersion13(data: SaveData): SaveData {
  const { buildings, ...rest } = data
  const mines = isRecord(buildings) ? numberOr(buildings.mine, 0) : 0
  return { ...rest, version: 13, map: worldMapWithMines(data, mines), activeQuest: withNoSupplies(data.activeQuest) }
}

/**
 * A new world map for an old save, made the same way a new game makes one
 * (from the save's seed and clock), with `mines` copper mines in the first village.
 */
function worldMapWithMines(data: SaveData, mines: number) {
  const seed = numberOr(data.seed, 0)
  const clock = numberOr(data.lastTickAt, 0)
  const map = newWorldMap(new SeededDice(seed ^ MAP_SEED_MIX), clock)
  const [first, ...others] = map.villages
  const firstWithMines = { ...first, buildings: { ...first.buildings, copperMine: mines } }
  return { ...map, villages: [firstWithMines, ...others] }
}

/** A quest under way from before supplies, given none (and so is its battle, whose units use no ammo). */
function withNoSupplies(quest: unknown): unknown {
  if (!isRecord(quest)) return quest
  return withBattle({ ...quest, supplies: emptySupplies() }, (battle) => ({
    ...battle,
    units: eachUnitOrNull(battle, (unit) => ({ ...unit, ammo: null })),
    supplies: emptySupplies(),
  }))
}

/**
 * Version 14 added the secondary weapon slot, and enemy abilities. Every
 * adventurer gets an empty secondary slot. In a battle under way, each
 * adventurer holds their main weapon with no spare, and each enemy gets the
 * ability its kind has now.
 */
function upgradeToVersion14(data: SaveData): SaveData {
  const adventurers = eachRecord(data.adventurers, withEmptySecondarySlot)
  const activeQuest = withBattle(data.activeQuest, (battle) => ({
    ...battle,
    units: eachUnitOrNull(battle, (unit) => withWeaponsAndAbility(unit, adventurers)),
  }))
  return { ...data, version: 14, adventurers, recruits: eachRecord(data.recruits, withEmptySecondarySlot), activeQuest }
}

/** One saved adventurer with an empty secondary weapon slot. */
function withEmptySecondarySlot(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  return { ...adventurer, gear: { ...adventurer.gear, secondary: null } }
}

/** One battle unit holding its adventurer's main weapon (no spare), or, for an enemy, its kind's ability. */
function withWeaponsAndAbility(unit: SaveData, adventurers: unknown): SaveData {
  const ability = unit.side === 'enemy' && typeof unit.kind === 'string' ? (ENEMIES[unit.kind]?.ability ?? null) : null
  const weapon = unit.side === 'party' ? mainWeaponOf(adventurers, unit.id) : null
  return { ...unit, weapon, spareWeapon: null, ability }
}

/** The main weapon worn by the roster's adventurer with this id, or null. */
function mainWeaponOf(adventurers: unknown, id: unknown): unknown {
  const found = Array.isArray(adventurers) ? adventurers.find((adventurer) => isRecord(adventurer) && adventurer.id === id) : undefined
  return isRecord(found) && isRecord(found.gear) ? (found.gear.weapon ?? null) : null
}

/**
 * The battle's units with `change` run on each, or null when the battle has
 * no list of units. (Versions 13 and 14 always did it this way, so they
 * still do; later upgrades leave such a battle alone instead.)
 */
function eachUnitOrNull(battle: SaveData, change: (unit: SaveData) => SaveData): unknown {
  return Array.isArray(battle.units) ? eachRecord(battle.units, change) : null
}

// --- Versions 15 to 22: Barrier, stables, fight scenes, secondary weapons, the tally, Haste, Ice Wall, forests ---

/** Version 15 added the Barrier miracle. In a battle under way, nobody has a Barrier up yet. */
function upgradeToVersion15(data: SaveData): SaveData {
  return upgradeBattle(data, 15, (battle) => eachUnit(battle, (unit) => ({ ...unit, barrierTurns: 0 })))
}

/** Version 16 added the stable. Every village starts with none. */
function upgradeToVersion16(data: SaveData): SaveData {
  const map = eachVillage(data.map, (village) =>
    isRecord(village.buildings) ? { ...village, buildings: { ...village.buildings, stable: 0 } } : village,
  )
  return { ...data, version: 16, map }
}

/** Version 17 added fight scenes. A battle under way starts with none. */
function upgradeToVersion17(data: SaveData): SaveData {
  return upgradeBattle(data, 17, (battle) => ({ ...battle, scenes: [], nextSceneId: 1 }))
}

/** Version 18 changed fight scenes to show spells and abilities too. A battle under way drops the old ones (they were already shown). */
function upgradeToVersion18(data: SaveData): SaveData {
  return upgradeBattle(data, 18, (battle) => ({ ...battle, scenes: [] }))
}

/**
 * Version 19 made the secondary slot take only secondary weapons (like the parrying knife).
 * A main weapon an adventurer carried as their secondary goes back to the stash.
 */
function upgradeToVersion19(data: SaveData): SaveData {
  const returnedToStash: unknown[] = []
  const adventurers = eachRecord(data.adventurers, (adventurer) => withOnlySecondaryWeaponCarried(adventurer, returnedToStash))
  const stash = Array.isArray(data.stash) ? [...data.stash, ...returnedToStash] : data.stash
  return { ...data, version: 19, adventurers, stash }
}

/** One saved adventurer with anything but a secondary weapon taken out of their secondary slot and pushed onto `returned`. */
function withOnlySecondaryWeaponCarried(adventurer: SaveData, returned: unknown[]): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  const carried = adventurer.gear.secondary
  if (typeof carried !== 'string' || isSecondaryWeapon(carried)) return adventurer
  returned.push(carried)
  return { ...adventurer, gear: { ...adventurer.gear, secondary: null } }
}

/** True for the id of a weapon that belongs in the secondary slot. */
function isSecondaryWeapon(id: string): boolean {
  return isGearId(id) && gearInfo(id).slot === 'secondary'
}

/** Version 20: the map starts counting convoys and raids, and an old-style away notice (copper only) is dropped. */
function upgradeToVersion20(data: SaveData): SaveData {
  const map = isRecord(data.map) ? { ...data.map, tally: emptyTally() } : data.map
  return { ...data, version: 20, map, awayEarnings: null }
}

/** Version 21 added the Haste and Ice Wall spells. In a battle under way, nobody is hasted and there's no ice. */
function upgradeToVersion21(data: SaveData): SaveData {
  return upgradeBattle(data, 21, (battle) => ({ ...eachUnit(battle, (unit) => ({ ...unit, hasteTurns: 0 })), ice: [] }))
}

/** Version 22 added forests to battle maps. A battle under way in an old save has none. */
function upgradeToVersion22(data: SaveData): SaveData {
  return upgradeBattle(data, 22, (battle) => withBattleMap(battle, (map) => ({ ...map, forests: [] })))
}

// --- Versions 23 to 27: village moods, bandit camps, event lines, mail, quest consequences ---

/** Version 23 added village moods (festivals, sicknesses, grateful villages). Every village starts in none. */
function upgradeToVersion23(data: SaveData): SaveData {
  // A save with no list of villages only gets the new version number
  // (its last quest's result is left alone too, as this upgrade always did).
  if (!hasVillageList(data.map)) return { ...data, version: 23 }
  const map = eachVillage(data.map, (village) => ({ ...village, mood: null }))
  const questResult = isRecord(data.questResult) ? { ...data.questResult, helpedVillage: null } : data.questResult
  return { ...data, version: 23, map, questResult }
}

/** Version 24 added bandit camps. No road has one yet, and no quest offered or under way clears one. */
function upgradeToVersion24(data: SaveData): SaveData {
  return {
    ...data,
    version: 24,
    map: eachVillage(data.map, (village) => ({ ...village, banditCamp: false })),
    questOffers: eachRecord(data.questOffers, (offer) => ({ ...offer, clearsCamp: null })),
    activeQuest: isRecord(data.activeQuest) ? { ...data.activeQuest, clearsCamp: null } : data.activeQuest,
    questResult: isRecord(data.questResult) ? { ...data.questResult, clearedCamp: null } : data.questResult,
  }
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
  const lastTickAt = numberOr(data.lastTickAt, 0)
  const seed = numberOr(data.seed, lastTickAt)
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

/** Version 28 added challenge ratings. Every quest made before then is CR 1, the same as every new quest for now. */
function upgradeToVersion28(data: SaveData): SaveData {
  return {
    ...data,
    version: 28,
    questOffers: eachRecord(data.questOffers, (offer) => ({ ...offer, challengeRating: DEFAULT_CHALLENGE_RATING })),
    activeQuest: isRecord(data.activeQuest) ? { ...data.activeQuest, challengeRating: DEFAULT_CHALLENGE_RATING } : data.activeQuest,
  }
}

// --- Version 29: the sword and shield became a lance and shield ---

/** The old and new id of the parry weapon. Written out here (not taken from the config) so this upgrade never changes. */
const OLD_PARRY_WEAPON = 'sword-and-shield'
const NEW_PARRY_WEAPON = 'lance-and-shield'

/**
 * Version 29 swapped the sword and shield for a lance and shield (same
 * numbers, still the parry weapon). Every copy of the old one turns into the
 * new one: in the stash, in heroes' and recruits' gear slots, in the hands of
 * units in a battle under way (and their spare weapon), and as the last quest's loot.
 */
function upgradeToVersion29(data: SaveData): SaveData {
  const renamed = upgradeBattle(data, 29, (battle) => eachUnit(battle, withLanceInHand))
  return {
    ...renamed,
    stash: Array.isArray(data.stash) ? data.stash.map(renamedWeapon) : data.stash,
    adventurers: eachRecord(data.adventurers, withLanceInGear),
    recruits: eachRecord(data.recruits, withLanceInGear),
    questResult: isRecord(data.questResult) ? { ...data.questResult, loot: renamedWeapon(data.questResult.loot) } : data.questResult,
  }
}

/** The new id for the old sword and shield; any other value stays as it is. */
function renamedWeapon(id: unknown): unknown {
  return id === OLD_PARRY_WEAPON ? NEW_PARRY_WEAPON : id
}

/** One saved adventurer with the old weapon renamed in every gear slot (weapon, armor, secondary). */
function withLanceInGear(adventurer: SaveData): SaveData {
  if (!isRecord(adventurer.gear)) return adventurer
  const gear = Object.fromEntries(Object.entries(adventurer.gear).map(([slot, id]) => [slot, renamedWeapon(id)]))
  return { ...adventurer, gear }
}

/** One battle unit with the old weapon renamed in its hand and in its spare weapon. */
function withLanceInHand(unit: SaveData): SaveData {
  const spareWeapon = isRecord(unit.spareWeapon) ? { ...unit.spareWeapon, weapon: renamedWeapon(unit.spareWeapon.weapon) } : unit.spareWeapon
  return { ...unit, weapon: renamedWeapon(unit.weapon), spareWeapon }
}

// --- Version 30: garrison troops ---

/**
 * A garrison's price before version 30: the first cost 20,000 copper, and each
 * one after it in the same village twice the last. Written out here (not taken
 * from the config) so this upgrade never changes.
 */
const OLD_GARRISON_FIRST_COST = 20_000
const OLD_GARRISON_PRICE_GROWTH = 2

/**
 * Version 30 added garrison troops. A village now has one garrison at most,
 * so any extra garrisons are taken down and paid back at what they cost.
 * Every garrison starts at level 1 with no troops and no escort set, convoys
 * on the road carry no troops, and there are no fights, fight result or upkeep owed yet.
 */
function upgradeToVersion30(data: SaveData): SaveData {
  let refund = 0
  const map = eachVillage(data.map, (village) => {
    const garrisons = garrisonsIn(village)
    refund += extraGarrisonsRefund(garrisons)
    return withTroopFields(village, garrisons)
  })
  return {
    ...data,
    version: 30,
    copper: typeof data.copper === 'number' ? data.copper + refund : data.copper,
    map: isRecord(map) ? { ...map, convoys: eachRecord(map.convoys, withNoEscort) } : map,
    fights: [],
    nextFightNumber: 1,
    fightResult: null,
    upkeepOwed: 0,
  }
}

/** How many garrisons a saved village has (0 if its buildings can't be read). */
function garrisonsIn(village: SaveData): number {
  return isRecord(village.buildings) ? Math.max(0, Math.floor(numberOr(village.buildings.garrison, 0))) : 0
}

/** What every garrison past the first cost: the 2nd 40,000, the 3rd 80,000, and so on. */
function extraGarrisonsRefund(garrisons: number): number {
  let total = 0
  for (let alreadyBuilt = 1; alreadyBuilt < garrisons; alreadyBuilt++) {
    total += Math.round(OLD_GARRISON_FIRST_COST * OLD_GARRISON_PRICE_GROWTH ** alreadyBuilt)
  }
  return total
}

/** One saved village with at most one garrison (at level 1 if it has one), and no troops or escort. */
function withTroopFields(village: SaveData, garrisons: number): SaveData {
  const kept = Math.min(1, garrisons)
  const buildings = isRecord(village.buildings) ? { ...village.buildings, garrison: kept } : village.buildings
  return { ...village, buildings, garrisonLevel: kept, troops: noTroops(), escort: noTroops() }
}

/** One saved convoy with no troops riding with it, moving (not frozen) and with no road check to come. */
function withNoEscort(convoy: SaveData): SaveData {
  return { ...convoy, troops: noTroops(), roadCheckAt: null, frozenAt: null }
}
