/**
 * Worn gear: what an adventurer's equipped items do for them.
 *
 * Everyone has two item slots, one weapon and one suit of armor, and both count here,
 * as do the stat points of the amulet they wear (see amulets.ts).
 *
 * The battle code (battle/units.ts) turns these numbers into a unit on the
 * grid, and garrison troops go through the very same rules (battle/troops.ts
 * dresses a troop up as an adventurer), so a guard's lance and shield parries
 * just like an adventurer's would.
 *
 * A unique hero (like Noelani) has empty slots but wears their own gear, which isn't in the
 * catalog: its attack, defense and reach are added here too (see src/uniqueHeroes/uniqueGear.ts).
 */
import type { Adventurer } from '../heroes/adventurers'
import { maxHp, STAT_NAMES, type StatName, type Stats } from '../heroes/stats'
import { statsWithAmulet } from './amulets'
import { armorAgilityCost, EQUIP_SLOTS, gearInfo } from './gearCatalog'
import type { BonusKind, GearId, GearInfo, WeaponRules } from './gear'
import { uniqueAttackStat, uniqueGearAttack, uniqueGearDefense, uniqueWeaponRules, withUniqueHpTimes } from '../uniqueHeroes/uniqueGear'

// ---------------------------------------------------------------------------
// Which items are on
// ---------------------------------------------------------------------------

/** The ids of what's in the adventurer's slots (weapon, then armor), skipping empty ones. */
export const equippedItems = (adventurer: Adventurer): GearId[] => {
  return EQUIP_SLOTS.map((slot) => adventurer.gear[slot]).filter((id): id is GearId => id !== null)
}

/** The weapon and armor in use: what counts for bonuses and stats. With one weapon each, that's everything equipped. */
export const wornItems = (adventurer: Adventurer): GearId[] => {
  return equippedItems(adventurer)
}

// ---------------------------------------------------------------------------
// Bonuses and stats
// ---------------------------------------------------------------------------

/** One kind of bonus from everything the adventurer is wearing, added up. */
export const gearBonus = (adventurer: Adventurer, kind: BonusKind): number => {
  return wornItems(adventurer).reduce((total, id) => total + itemBonus(id, kind), 0)
}

/** One item's bonus of one kind, or 0 if it doesn't give that kind. */
const itemBonus = (id: GearId, kind: BonusKind): number => {
  return gearInfo(id).bonus[kind] ?? 0
}

/**
 * The stats an adventurer fights with: their own stats, plus their amulet's points
 * and what robes and suits raise, minus the Agility their armor takes away (never below 0).
 */
export const effectiveStats = (adventurer: Adventurer): Stats => {
  // statsWithAmulet gives back a new object, so the adventurer's own stats are never changed.
  const stats = statsWithAmulet(adventurer)
  for (const id of wornItems(adventurer)) {
    applyItemToStats(stats, gearInfo(id))
  }
  // Only clamp once every item is counted, so a bonus can make up for armor's Agility cost.
  return withNoStatBelowZero(stats)
}

/** Adds the item's stat bonuses and takes off its armor's Agility cost. Changes `stats` in place. */
const applyItemToStats = (stats: Stats, info: GearInfo): void => {
  for (const name of STAT_NAMES) stats[name] += info.statBonus?.[name] ?? 0
  if (info.weight) stats.agility -= armorAgilityCost(info.weight)
}

/**
 * A hero's most HP: from their stats with their amulet's points (an amulet putting points
 * into Toughness or Strength raises it). Weapons and armor don't change HP. A unique hero's
 * is then multiplied by their config's `hpTimes` (1 if left out; 0.75 for Vairess, see uniqueGear.ts).
 */
export const heroMaxHp = (adventurer: Adventurer): number => {
  return withUniqueHpTimes(adventurer, maxHp(statsWithAmulet(adventurer), adventurer.level))
}

/** The same stats with any negative number raised to 0. */
const withNoStatBelowZero = (stats: Stats): Stats => {
  const clamped = { ...stats }
  for (const name of STAT_NAMES) clamped[name] = Math.max(0, clamped[name])
  return clamped
}

// ---------------------------------------------------------------------------
// Attack and defense
// ---------------------------------------------------------------------------

/** Which stat the adventurer's hits use: the weapon's attack stat (a unique hero's own weapon's, like Vairess's Agility), or Strength. */
export const attackStatOf = (adventurer: Adventurer): StatName => {
  const weapon = adventurer.gear.weapon
  return (weapon && gearInfo(weapon).attackStat) || uniqueAttackStat(adventurer) || 'strength'
}

/** Physical hit power: the attack stat (Strength, or Agility with a dagger) plus the weapon's attack (and any unique weapon's). */
export const attackPower = (adventurer: Adventurer): number => {
  return adventurer.stats[attackStatOf(adventurer)] + gearBonus(adventurer, 'attack') + uniqueGearAttack(adventurer)
}

/** How much physical damage gets cut: Toughness plus the armor bonus from gear (and any unique outfit's). */
export const physicalDefense = (adventurer: Adventurer): number => {
  return adventurer.stats.toughness + gearBonus(adventurer, 'armor') + uniqueGearDefense(adventurer)
}

/**
 * The weapon's rules for battle: how near and far it hits, whether it parries,
 * can move and shoot, arcs, or stops dodging. Bare hands (no weapon) and
 * plain weapons get the defaults: hit the next tile, no special rules.
 *
 * This is where a weapon's battle rules are read from its config line, so a
 * weapon's own second kind of attack (if one is added later) would be read here too.
 */
export const weaponRules = (adventurer: Adventurer): WeaponRules => {
  const weapon = adventurer.gear.weapon ? gearInfo(adventurer.gear.weapon) : null
  return {
    range: weapon?.range ?? 1,
    minRange: weapon?.minRange ?? 1,
    // A weapon that can't parry (the great hammer) never does, whatever else it says.
    parries: (weapon?.parries ?? false) && !weapon?.cantParry,
    counters: weapon?.counters ?? false,
    cantMoveAndShoot: weapon?.cantMoveAndShoot ?? false,
    arcs: weapon?.arcs ?? false,
    noDodge: weapon?.noDodge ?? false,
    focus: weapon?.focus ?? null,
    ammo: weapon?.ammo ?? null,
    // A unique hero's own weapon (Noelani's twin pistols) sets the reach and the ammo.
    ...uniqueWeaponRules(adventurer),
  }
}
