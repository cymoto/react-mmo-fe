/**
 * Worn gear: what an adventurer's equipped items do for them.
 *
 * Only the main weapon and the armor count here. The secondary weapon is
 * carried, not used, until it's switched to in battle (see withSwappedWeapons).
 *
 * The battle code (battle/units.ts) turns these numbers into a unit on the
 * grid, and garrison troops go through the very same rules (battle/troops.ts
 * dresses a troop up as an adventurer), so a guard's lance and shield parries
 * just like an adventurer's would.
 */
import type { Adventurer } from '../heroes/adventurers'
import { STAT_NAMES, type StatName, type Stats } from '../heroes/stats'
import { armorAgilityCost, EQUIP_SLOTS, gearInfo } from './gearCatalog'
import type { BonusKind, EquipSlot, GearId, GearInfo, WeaponRules } from './gear'

// ---------------------------------------------------------------------------
// Which items are on
// ---------------------------------------------------------------------------

/** The slots whose items count for bonuses and stats: the secondary weapon doesn't. */
const SLOTS_IN_USE: readonly EquipSlot[] = ['weapon', 'armor']

/** The ids of what's in the adventurer's slots (the secondary weapon too), skipping empty ones. */
export function equippedItems(adventurer: Adventurer): GearId[] {
  return filledSlots(adventurer, EQUIP_SLOTS)
}

/** The weapon and armor in use: what counts for bonuses and stats. The secondary weapon doesn't. */
export function wornItems(adventurer: Adventurer): GearId[] {
  return filledSlots(adventurer, SLOTS_IN_USE)
}

/** The items in these slots, in the same order, skipping empty slots. */
function filledSlots(adventurer: Adventurer, slots: readonly EquipSlot[]): GearId[] {
  // Old saves may have no secondary slot at all (undefined), so treat that as empty too.
  return slots.map((slot) => adventurer.gear[slot] ?? null).filter((id): id is GearId => id !== null)
}

/** The adventurer as if they had switched to their secondary weapon (their main one goes to the secondary slot). */
export function withSwappedWeapons(adventurer: Adventurer): Adventurer {
  const { weapon, secondary } = adventurer.gear
  return { ...adventurer, gear: { ...adventurer.gear, weapon: secondary ?? null, secondary: weapon } }
}

// ---------------------------------------------------------------------------
// Bonuses and stats
// ---------------------------------------------------------------------------

/** One kind of bonus from everything the adventurer is wearing, added up. */
export function gearBonus(adventurer: Adventurer, kind: BonusKind): number {
  return wornItems(adventurer).reduce((total, id) => total + itemBonus(id, kind), 0)
}

/** One item's bonus of one kind, or 0 if it doesn't give that kind. */
function itemBonus(id: GearId, kind: BonusKind): number {
  return gearInfo(id).bonus[kind] ?? 0
}

/**
 * The stats an adventurer fights with: their own stats, plus what robes and
 * suits raise, minus the Agility their armor takes away (never below 0).
 */
export function effectiveStats(adventurer: Adventurer): Stats {
  // A copy, so the adventurer's own stats are never changed.
  const stats = { ...adventurer.stats }
  for (const id of wornItems(adventurer)) {
    applyItemToStats(stats, gearInfo(id))
  }
  // Only clamp once every item is counted, so a bonus can make up for armor's Agility cost.
  return withNoStatBelowZero(stats)
}

/** Adds the item's stat bonuses and takes off its armor's Agility cost. Changes `stats` in place. */
function applyItemToStats(stats: Stats, info: GearInfo): void {
  for (const name of STAT_NAMES) stats[name] += info.statBonus?.[name] ?? 0
  if (info.weight) stats.agility -= armorAgilityCost(info.weight)
}

/** The same stats with any negative number raised to 0. */
function withNoStatBelowZero(stats: Stats): Stats {
  const clamped = { ...stats }
  for (const name of STAT_NAMES) clamped[name] = Math.max(0, clamped[name])
  return clamped
}

// ---------------------------------------------------------------------------
// Attack and defense
// ---------------------------------------------------------------------------

/** Which stat the adventurer's hits use: the weapon's attack stat, or Strength. */
export function attackStatOf(adventurer: Adventurer): StatName {
  const weapon = adventurer.gear.weapon
  return (weapon && gearInfo(weapon).attackStat) || 'strength'
}

/** Physical hit power: the attack stat (Strength, or Agility with a dagger) plus the weapon's attack. */
export function attackPower(adventurer: Adventurer): number {
  return adventurer.stats[attackStatOf(adventurer)] + gearBonus(adventurer, 'attack')
}

/** How much physical damage gets cut: Toughness plus the armor bonus from gear. */
export function physicalDefense(adventurer: Adventurer): number {
  return adventurer.stats.toughness + gearBonus(adventurer, 'armor')
}

/**
 * The weapon's rules for battle: how near and far it hits, whether it parries,
 * can move and shoot, arcs, or stops dodging. Bare hands (no weapon) and
 * plain weapons get the defaults: hit the next tile, no special rules.
 */
export function weaponRules(adventurer: Adventurer): WeaponRules {
  const weapon = adventurer.gear.weapon ? gearInfo(adventurer.gear.weapon) : null
  return {
    range: weapon?.range ?? 1,
    minRange: weapon?.minRange ?? 1,
    parries: weapon?.parries ?? false,
    counters: weapon?.counters ?? false,
    cantMoveAndShoot: weapon?.cantMoveAndShoot ?? false,
    arcs: weapon?.arcs ?? false,
    noDodge: weapon?.noDodge ?? false,
    ammo: weapon?.ammo ?? null,
  }
}
