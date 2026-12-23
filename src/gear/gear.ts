/**
 * Gear: weapons and armor sold at the armory.
 *
 * There are no classes, so any adventurer can use any item, as long as
 * their stats meet what the item needs (like "Strength 3").
 * Every adventurer has three slots: a main weapon, armor, and a secondary
 * weapon they carry to switch to in battle.
 *
 * Some items have rules of their own:
 * - Armor comes in weights. Light, medium and heavy armor need more
 *   Toughness and Strength the heavier it is, and each takes some Agility
 *   away. Cloth (robes, vests, the combat suit) has no weight and costs no Agility.
 * - Robes and the combat suit raise a stat while worn.
 * - A dagger hits with Agility instead of Strength.
 * - A lance and shield lets its wearer parry (see battle/parry.ts).
 * - A bow and a musket hit from further away; a musket can't move and shoot in the same turn.
 * - A mortar hits with Wisdom from 5 to 10 tiles away and fires over
 *   mountains, but it can't move and shoot, and its holder can't dodge.
 *
 * The items and their numbers live in the config files src/config/weapons.ts
 * and src/config/armor.ts (all first guesses, easy to change).
 */
import type { Adventurer } from '../heroes/adventurers'
import { ARMOR, ARMOR_WEIGHTS } from '../config/armor'
import { SECONDARY_WEAPONS, WEAPONS } from '../config/weapons'
import { meetsStatNeeds, STAT_INFO, STAT_NAMES, type StatName, type StatNeeds, type Stats } from '../heroes/stats'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ARMOR_WEIGHTS }

/** 'secondary' is for the small weapons that only go in the secondary slot (see src/config/weapons.ts). */
export type GearSlot = 'weapon' | 'armor' | 'secondary'

/** The kinds of bonus gear can give in battle. */
export type BonusKind = 'attack' | 'spellPower' | 'miraclePower' | 'armor'

/** How heavy a suit of armor is. Cloth has no weight at all. */
export type ArmorWeight = 'light' | 'medium' | 'heavy'

export interface GearInfo {
  name: string
  slot: GearSlot
  /** The price in copper. */
  price: number
  /** The lowest stats needed to equip it. A stat that isn't listed isn't needed. */
  needs: StatNeeds
  /** What it adds. "armor" adds to Toughness's cut to physical damage taken. */
  bonus: Partial<Record<BonusKind, number>>
  /** Armor only: light, medium or heavy. Left out for cloth. */
  weight?: ArmorWeight
  /** Stats it raises while worn, like { faith: 2 }. */
  statBonus?: Partial<Stats>
  /** Weapons only: which stat its hits use. Strength unless it says otherwise. */
  attackStat?: StatName
  /** Weapons only: how far away it hits, in steps. 1 (next to you) unless it says otherwise. */
  range?: number
  /** True for a lance and shield: the wearer can parry hits. */
  parries?: boolean
  /** True for a musket: no shooting after walking in the same turn. */
  cantMoveAndShoot?: boolean
  /** Weapons only: the closest a target can be, in steps. 1 (next to you) unless it says otherwise. */
  minRange?: number
  /** True for a mortar: its shots arc over mountains, so they don't need a clear line. */
  arcs?: boolean
  /** True for a mortar: its holder can't dodge hits at all. */
  noDodge?: boolean
  /** Weapons only: what each attack uses up from the quest's supplies, like 1 arrow. */
  ammo?: AmmoUse
}

/** The supplies a weapon can use up. */
export type AmmoKind = 'arrows' | 'gunpowder'

/** What one attack uses up from the quest's supplies, like { kind: 'arrows', perAttack: 1 }. */
export interface AmmoUse {
  kind: AmmoKind
  perAttack: number
}

/** Every item the armory sells, by id: the weapons, the secondary weapons, then the armor (see src/config/weapons.ts and armor.ts). */
export const GEAR = { ...WEAPONS, ...SECONDARY_WEAPONS, ...ARMOR }

export type GearId = keyof typeof GEAR

/** Every item id, in the order the armory lists them. */
export const GEAR_IDS = Object.keys(GEAR) as GearId[]

/** The secondary weapons' ids: the only items that go in the secondary slot. */
export const SECONDARY_IDS = GEAR_IDS.filter((id) => gearInfo(id).slot === 'secondary')

/**
 * What one adventurer has equipped: an item id per slot, or null for an
 * empty slot. The secondary weapon is carried, not used: it adds nothing
 * until they switch to it in battle (see switchWeapon in battle/playerTurn.ts).
 */
export interface EquippedGear {
  weapon: GearId | null
  armor: GearId | null
  secondary?: GearId | null
}

/** The slots an adventurer has: weapon, armor and secondary. Each item goes only in its own. */
export type EquipSlot = GearSlot

/** Every slot, in the order the rules go through them: main weapon, armor, then the secondary weapon. */
export const EQUIP_SLOTS: readonly EquipSlot[] = ['weapon', 'armor', 'secondary']

/** True if the text is the name of a slot. Actions come in as plain data, so the rules check. */
export function isEquipSlot(slot: string): slot is EquipSlot {
  return (EQUIP_SLOTS as readonly string[]).includes(slot)
}

/** True if the text is the id of a real item. Actions come in as plain data, so the rules check. */
export function isGearId(id: string): id is GearId {
  return id in GEAR
}

/** Looks up an item's details. (A small helper so other files don't need the `as` below.) */
export function gearInfo(id: GearId): GearInfo {
  return GEAR[id] as GearInfo
}

/** The item's price in copper. */
export function gearPrice(id: GearId): number {
  return gearInfo(id).price
}

/** True if every stat the item needs is high enough on this adventurer (their own stats, before gear). */
export function meetsNeeds(adventurer: Adventurer, id: GearId): boolean {
  return meetsStatNeeds(adventurer.stats, gearInfo(id).needs)
}

/** One kind of bonus from everything the adventurer is wearing, added up. */
export function gearBonus(adventurer: Adventurer, kind: BonusKind): number {
  return wornItems(adventurer).reduce((total, id) => total + itemBonus(id, kind), 0)
}

/** One item's bonus of one kind, or 0 if it doesn't give that kind. */
function itemBonus(id: GearId, kind: BonusKind): number {
  return gearInfo(id).bonus[kind] ?? 0
}

/** How much Agility armor of this weight takes away while worn. */
export function armorAgilityCost(weight: ArmorWeight): number {
  return ARMOR_WEIGHTS[weight].agilityCost
}

/**
 * The stats an adventurer fights with: their own stats, plus what robes and
 * suits raise, minus the Agility their armor takes away (never below 0).
 */
export function effectiveStats(adventurer: Adventurer): Stats {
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

export interface WeaponRules {
  range: number
  minRange: number
  parries: boolean
  cantMoveAndShoot: boolean
  arcs: boolean
  noDodge: boolean
  /** What each attack uses up from the quest's supplies, or null. */
  ammo: AmmoUse | null
}

/** The weapon's rules for battle: how near and far it hits, whether it parries, can move and shoot, arcs, or stops dodging. */
export function weaponRules(adventurer: Adventurer): WeaponRules {
  const weapon = adventurer.gear.weapon ? gearInfo(adventurer.gear.weapon) : null
  return {
    range: weapon?.range ?? 1,
    minRange: weapon?.minRange ?? 1,
    parries: weapon?.parries ?? false,
    cantMoveAndShoot: weapon?.cantMoveAndShoot ?? false,
    arcs: weapon?.arcs ?? false,
    noDodge: weapon?.noDodge ?? false,
    ammo: weapon?.ammo ?? null,
  }
}

/** The ids of what's in the adventurer's slots (the secondary weapon too), skipping empty ones. */
export function equippedItems(adventurer: Adventurer): GearId[] {
  return filledSlots(adventurer, EQUIP_SLOTS)
}

/** The weapon and armor in use: what counts for bonuses and stats. The secondary weapon doesn't. */
export function wornItems(adventurer: Adventurer): GearId[] {
  return filledSlots(adventurer, ['weapon', 'armor'])
}

/** The items in these slots, in the same order, skipping empty slots. */
function filledSlots(adventurer: Adventurer, slots: readonly EquipSlot[]): GearId[] {
  // Old saves may have no secondary slot at all (undefined), so treat that as empty too.
  return slots.map((slot) => adventurer.gear[slot] ?? null).filter((id): id is GearId => id !== null)
}

/** The adventurer as if they had switched to their secondary weapon (their main one goes to the secondary slot). */
export function withSwappedWeapons(adventurer: Adventurer): Adventurer {
  return { ...adventurer, gear: { ...adventurer.gear, weapon: adventurer.gear.secondary ?? null, secondary: adventurer.gear.weapon } }
}

/** A short line like "+3 attack, +1 armor, can parry" for showing what an item does. */
export function describeBonus(id: GearId): string {
  const info = gearInfo(id)
  return [...bonusParts(info), ...statBonusParts(info), ...ruleParts(info)].join(', ')
}

/** How each kind of bonus is named on screen. */
const BONUS_LABELS: Record<BonusKind, string> = {
  attack: 'attack',
  spellPower: 'spell power',
  miraclePower: 'miracle power',
  armor: 'armor',
}

/** "+3 attack", "+1 armor" and so on. */
function bonusParts(info: GearInfo): string[] {
  const bonuses = Object.entries(info.bonus) as [BonusKind, number][]
  return bonuses.map(([kind, amount]) => `+${amount} ${BONUS_LABELS[kind]}`)
}

/** "+2 Faith" and so on, for robes and suits. */
function statBonusParts(info: GearInfo): string[] {
  const raised = Object.entries(info.statBonus ?? {}) as [StatName, number][]
  return raised.map(([stat, amount]) => `+${amount} ${STAT_INFO[stat].label}`)
}

/** The special rules, in a few words each, in a fixed order. */
function ruleParts(info: GearInfo): string[] {
  const parts: string[] = []
  if (info.weight) parts.push(`${info.weight} armor, -${armorAgilityCost(info.weight)} Agility`)
  if (info.attackStat && info.attackStat !== 'strength') parts.push(`hits with ${STAT_INFO[info.attackStat].label}`)
  if (info.range && info.range > 1) parts.push(describeRange(info.range, info.minRange))
  if (info.arcs) parts.push('fires over mountains')
  if (info.parries) parts.push('can parry')
  if (info.cantMoveAndShoot) parts.push("can't move and shoot")
  if (info.noDodge) parts.push('no dodging while held')
  if (info.ammo) parts.push(describeAmmo(info.ammo))
  return parts
}

/** "range 4", or "range 5 to 10" for a weapon that can't hit close up. */
function describeRange(range: number, minRange: number | undefined): string {
  return minRange ? `range ${minRange} to ${range}` : `range ${range}`
}

/** "uses 1 arrow per attack", "uses 5 gunpowder per attack" and so on. */
function describeAmmo(ammo: AmmoUse): string {
  return `uses ${ammo.perAttack} ${ammoWord(ammo.kind, ammo.perAttack)} per attack`
}

/** The word for the ammo: "arrow" or "arrows" by how many; gunpowder is the same either way. */
function ammoWord(kind: AmmoKind, count: number): string {
  if (kind === 'arrows') return count === 1 ? 'arrow' : 'arrows'
  return 'gunpowder'
}
