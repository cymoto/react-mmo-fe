/**
 * Save upgrades for versions 13 and 14: the world map, supplies, the
 * secondary weapon slot and enemy abilities (see ../saveUpgrades.ts for how
 * the steps run, one version at a time).
 */
import { ENEMIES } from '../../../battle/enemies/enemies'
import { emptySupplies } from '../../../map/resources'
import { newWorldMap } from '../../../map/worldMap'
import { MAP_SEED_MIX } from '../../gameState'
import { SeededDice } from '../../random'
import { eachRecord, isRecord, numberOr, withBattle, type SaveData } from '../saveData'

/**
 * Version 13 swapped the village's Mines for the world map. The map gets
 * five freshly named villages, and the Mines the player owned become copper
 * mines in the first village, so no income is lost. A quest under way gets
 * no supplies, and a battle under way gets none either (its units use no ammo).
 */
export function upgradeToVersion13(data: SaveData): SaveData {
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
export function upgradeToVersion14(data: SaveData): SaveData {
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
