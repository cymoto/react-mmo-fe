/**
 * Garrison troops as battle units.
 *
 * A troop fights like an adventurer: the player moves it, attacks, casts and
 * plays the quick-time games with it. So it's built the same way: its stats
 * and gear (from src/config/troopStats.ts) go through the same rules that
 * turn an adventurer's gear into battle numbers (see unitFromAdventurer in
 * party/adventurerUnit.ts and gear.ts). That's what makes a rifleman's musket unable to
 * move and shoot, a guard's lance and shield parry, and so on. (A pirate mercenary
 * wears an outfit that's only a picture, see src/config/troopOutfits.ts, so the
 * rules count it as wearing no armor.)
 *
 * On top of that, every troop gets stronger with its village's garrison
 * level (TROOP_LEVEL_BONUS for each level above 1).
 *
 * Troop ids look like "troop-guard-2": the kind, then a number, so after a
 * fight anyone can count who's still standing of each kind (see fightSetups.ts).
 */
import type { Adventurer } from '../../heroes/adventurers'
import { DEFAULT_HERO_LOOK } from '../../heroes/heroLook'
import type { GearId } from '../../gear/gear'
import { isTroopOutfit } from '../../config/troopOutfits'
import { maxHp } from '../../heroes/stats'
import { isTroopKind, type TroopKind } from '../../config/troops'
import { TROOP_HP_LEVEL, TROOP_LEVEL_BONUS, TROOP_LOADOUTS } from '../../config/troopStats'
import type { Tile } from '../grid'
import { unitFromAdventurer } from '../party/adventurerUnit'
import type { BattleUnit } from '../units'

/** The start of every troop's id. */
const TROOP_ID_PREFIX = 'troop-'

/** The id of the `number`th troop of a kind in a battle, like "troop-guard-2". */
export const troopId = (kind: TroopKind, number: number): string => {
  return `${TROOP_ID_PREFIX}${kind}-${number}`
}

/** The kind of troop an id belongs to ("troop-guard-2" -> "guard"), or null if it isn't a troop's id. */
export const troopKindOf = (id: string): TroopKind | null => {
  // The pattern: "troop-", then letters (the kind), then "-", then digits (the number).
  const match = /^troop-([a-z]+)-\d+$/.exec(id)
  return match && isTroopKind(match[1]) ? match[1] : null
}

/** True for a garrison troop's unit. */
export const isTroop = (unit: BattleUnit): boolean => {
  return troopKindOf(unit.id) !== null
}

/**
 * A troop stepping onto the grid at full HP, MP and Divinity, on the player's side.
 * `level` is its village's garrison level; anything below 1 counts as 1, and it's rounded down.
 */
export const troopUnit = (kind: TroopKind, level: number, id: string, tile: Tile): BattleUnit => {
  const soldier = troopAsAdventurer(kind, id)
  // A troop keeps its own picture, so the hero look its stand-in adventurer had is dropped
  // ("look: _noLook" takes that field out; the rest of the unit is kept as `geared`).
  const { look: _noLook, ...geared } = unitFromAdventurer(soldier, maxHp(soldier.stats, TROOP_HP_LEVEL), {}, tile)
  const loadout = TROOP_LOADOUTS[kind]
  // Troops have no gear choices, so they always cast at full strength (no weak spells or miracles; see castingFocus.ts).
  const drawn = { ...geared, kind, outfit: { armor: loadout.armor, weapon: loadout.weapon }, weakSchools: undefined }
  return withLevelBonus(drawn, levelsAbove1(level))
}

/**
 * The troop dressed up as an adventurer, so the adventurers' gear rules (and the info popup)
 * can be reused as they are. It never joins the roster: only its name, stats, gear and spells matter.
 */
export const troopAsAdventurer = (kind: TroopKind, id: string): Adventurer => {
  const loadout = TROOP_LOADOUTS[kind]
  return {
    id,
    name: `${loadout.name} ${troopNumberOf(id)}`.trim(),
    level: TROOP_HP_LEVEL,
    experience: 0,
    skillPoints: 0,
    attributePoints: 0,
    stats: { ...loadout.stats },
    startingStats: { ...loadout.stats },
    gear: { weapon: loadout.weapon, armor: troopGearArmor(kind) },
    deity: null,
    blessingsBought: 0,
    spells: [...loadout.spells],
    // Only heroes are drawn with a look, so this is just a placeholder; troopUnit drops it.
    look: DEFAULT_HERO_LOOK,
    // They carry no items.
    items: {},
  }
}

/**
 * The armor a troop wears as far as the battle rules go: its armor from the armory,
 * or null for a troop in an outfit that's only a picture (the shirtless pirate mercenary).
 */
export const troopGearArmor = (kind: TroopKind): GearId | null => {
  const { armor } = TROOP_LOADOUTS[kind]
  return isTroopOutfit(armor) ? null : armor
}

/** The number at the end of a troop id ("troop-guard-2" -> "2"), or "" for any other id. */
const troopNumberOf = (id: string): string => {
  return /-(\d+)$/.exec(id)?.[1] ?? ''
}

/** How many garrison levels above 1 count: level 3 gives 2, anything at or below 1 gives 0. */
const levelsAbove1 = (level: number): number => {
  return Number.isFinite(level) ? Math.max(0, Math.floor(level) - 1) : 0
}

/** The troop with TROOP_LEVEL_BONUS added this many times: more HP (and full), attack and defense. */
const withLevelBonus = (unit: BattleUnit, levels: number): BattleUnit => {
  if (levels === 0) return unit
  const hp = unit.maxHp + TROOP_LEVEL_BONUS.hp * levels
  return {
    ...unit,
    hp,
    maxHp: hp,
    attack: unit.attack + TROOP_LEVEL_BONUS.attack * levels,
    defense: unit.defense + TROOP_LEVEL_BONUS.defense * levels,
  }
}
