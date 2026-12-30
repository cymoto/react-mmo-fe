/**
 * Making an adventurer's battle unit: their stats after gear and the quest's
 * changes, everything their one weapon brings (reach, ammo, parry...), and the items they carry.
 * What a unit is, is in ../units.ts.
 */
import type { Adventurer } from '../../heroes/adventurers'
import { attackPower, effectiveStats, gearBonus, physicalDefense, weaponRules, type AmmoKind, type GearId } from '../../gear/gear'
import { maxDivinity, maxMp, STAT_NAMES, type Stats } from '../../heroes/stats'
import type { Tile } from '../grid'
import { usableSpells, type SpellSchool } from '../magic/spells'
import { weakSchoolsFor } from '../magic/castingFocus'
import { freshTurnState, moveRangeFor, type BattleUnit } from '../units'
import { uniqueHeroStance } from '../../uniqueHeroes/heroUnit'

/** Everything about a unit that comes from its weapon (and its gear's bonuses), worked out when the battle starts. */
interface WeaponStance {
  weapon: GearId | null
  attack: number
  spellPower: number
  miraclePower: number
  /** The kinds of magic they cast weakly: whatever their weapon doesn't power (see castingFocus.ts). */
  weakSchools: SpellSchool[]
  defense: number
  attackRange: number
  minAttackRange: number
  arcs: boolean
  noDodge: boolean
  ammo: { kind: AmmoKind; perAttack: number } | null
  canParry: boolean
  counterAttack: boolean
  cantMoveAndShoot: boolean
}


/**
 * An adventurer stepping onto the grid. `hp` is what they have left on the
 * quest; MP and Divinity start full. `bonus` is the quest's stat changes.
 * They fight with their stats after gear (robes raise a stat, armor takes
 * Agility away), plus the quest's changes.
 */
export const unitFromAdventurer = (adventurer: Adventurer, hp: number, bonus: Partial<Stats>, tile: Tile): BattleUnit => {
  const stats = withBonus(effectiveStats(adventurer), bonus)
  const mp = maxMp(stats)
  const divinity = maxDivinity(stats)
  return {
    ...freshTurnState(),
    id: adventurer.id,
    side: 'party',
    name: adventurer.name,
    kind: 'adventurer',
    tile,
    hp,
    maxHp: hp,
    mp,
    maxMp: mp,
    divinity,
    maxDivinity: divinity,
    ...weaponStance(adventurer, stats),
    resistance: stats.wisdom,
    agility: stats.agility,
    toughness: stats.toughness,
    strength: stats.strength,
    attackKind: 'physical',
    ability: null,
    moveRange: moveRangeFor(stats.agility),
    spells: usableSpells(adventurer.spells, stats.agility),
    ai: null,
    // Only heroes have a look; troops built through here drop it again (see garrison/troops.ts).
    look: adventurer.look,
    ...carriedItems(adventurer),
    // A unique hero (like Noelani) has their own weapon and a marker for their abilities; anyone else gets nothing here.
    ...uniqueHeroStance(adventurer, stats),
  }
}

/**
 * The items the hero carries, copied onto their unit (see src/items/): { items: { potion: 2 } },
 * or nothing at all when they carry none, so a unit with no bag stays as it always was.
 */
const carriedItems = (adventurer: Adventurer): Pick<BattleUnit, 'items'> => {
  // "?? {}" in case an adventurer comes from somewhere older than items (a playground setup kept on the screen).
  const items = adventurer.items ?? {}
  return Object.keys(items).length > 0 ? { items: { ...items } } : {}
}

/** The weapon-made numbers for an adventurer holding their weapon, with these fighting stats. */
const weaponStance = (adventurer: Adventurer, stats: Stats): WeaponStance => {
  const geared = { ...adventurer, stats }
  const rules = weaponRules(adventurer)
  return {
    weapon: adventurer.gear.weapon,
    attack: attackPower(geared),
    spellPower: stats.intelligence + gearBonus(geared, 'spellPower'),
    miraclePower: stats.faith + gearBonus(geared, 'miraclePower'),
    // A staff powers spells and a holy mace miracles; the other kind (or both, with any other weapon) is weak.
    weakSchools: weakSchoolsFor(rules.focus),
    defense: physicalDefense(geared),
    attackRange: rules.range,
    minAttackRange: rules.minRange,
    arcs: rules.arcs,
    noDodge: rules.noDodge,
    ammo: rules.ammo,
    canParry: rules.parries,
    counterAttack: rules.counters,
    cantMoveAndShoot: rules.cantMoveAndShoot,
  }
}

/** The stats with the quest's changes added, never below 0. */
const withBonus = (stats: Stats, bonus: Partial<Stats>): Stats => {
  const result = { ...stats }
  for (const name of STAT_NAMES) result[name] = Math.max(0, stats[name] + (bonus[name] ?? 0))
  return result
}
