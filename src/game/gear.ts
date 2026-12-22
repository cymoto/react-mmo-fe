/**
 * Gear: weapons and armor sold at the armory.
 *
 * There are no classes, so any adventurer can use any item, as long as
 * their stats meet what the item needs (like "Strength 3").
 * Every adventurer has two slots: one weapon and one armor.
 *
 * Some items have rules of their own:
 * - Armor comes in weights. Light, medium and heavy armor need more
 *   Toughness and Strength the heavier it is, and each takes some Agility
 *   away. Cloth (robes, vests, the combat suit) has no weight and costs no Agility.
 * - Robes and the combat suit raise a stat while worn.
 * - A dagger hits with Agility instead of Strength.
 * - A sword and shield lets its wearer parry (see battle/parry.ts).
 * - A bow and a musket hit from further away; a musket can't move and shoot in the same turn.
 * - A mortar hits with Wisdom from 5 to 10 tiles away and fires over
 *   mountains, but it can't move and shoot, and its holder can't dodge.
 *
 * All the items and numbers here are first guesses, easy to change.
 */
import type { Adventurer } from './adventurers'
import { STAT_INFO, STAT_NAMES, type StatName, type Stats } from './stats'

export type GearSlot = 'weapon' | 'armor'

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
  needs: Partial<Record<StatName, number>>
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
  /** True for a sword and shield: the wearer can parry hits. */
  parries?: boolean
  /** True for a musket: no shooting after walking in the same turn. */
  cantMoveAndShoot?: boolean
  /** Weapons only: the closest a target can be, in steps. 1 (next to you) unless it says otherwise. */
  minRange?: number
  /** True for a mortar: its shots arc over mountains, so they don't need a clear line. */
  arcs?: boolean
  /** True for a mortar: its holder can't dodge hits at all. */
  noDodge?: boolean
}

/** What each armor weight needs and how much Agility it takes away while worn. */
export const ARMOR_WEIGHTS: Record<ArmorWeight, { needs: Partial<Record<StatName, number>>; agilityCost: number }> = {
  light: { needs: { toughness: 2, strength: 2 }, agilityCost: 1 },
  medium: { needs: { toughness: 4, strength: 4 }, agilityCost: 3 },
  heavy: { needs: { toughness: 6, strength: 6 }, agilityCost: 5 },
}

/** A suit of light, medium or heavy armor: its needs come from its weight. */
function armorOfWeight(name: string, weight: ArmorWeight, price: number, armor: number): GearInfo {
  return { name, slot: 'armor', price, needs: ARMOR_WEIGHTS[weight].needs, bonus: { armor }, weight }
}

/** Robes and suits: cloth that raises one stat by 2 and needs a little of it. */
function clothThatRaises(name: string, stat: StatName, price: number): GearInfo {
  return { name, slot: 'armor', price, needs: { [stat]: 2 }, bonus: { armor: 1 }, statBonus: { [stat]: 2 } }
}

/** Every item the armory sells, by id. */
export const GEAR = {
  // Weapons
  'wooden-club': { name: 'Wooden club', slot: 'weapon', price: 500, needs: {}, bonus: { attack: 1 } },
  dagger: { name: 'Dagger', slot: 'weapon', price: 1_500, needs: { agility: 3 }, bonus: { attack: 2 }, attackStat: 'agility' },
  'short-sword': { name: 'Short sword', slot: 'weapon', price: 2_000, needs: { strength: 3 }, bonus: { attack: 3 } },
  'sword-and-shield': {
    name: 'Sword and shield',
    slot: 'weapon',
    price: 4_000,
    needs: { strength: 3, toughness: 2 },
    bonus: { attack: 3, armor: 1 },
    parries: true,
  },
  'hunting-bow': { name: 'Hunting bow', slot: 'weapon', price: 2_000, needs: { agility: 3 }, bonus: { attack: 3 }, range: 2 },
  // A musket with a bayonet (the bayonet is only in the picture for now).
  musket: {
    name: 'Musket',
    slot: 'weapon',
    price: 6_000,
    needs: { wisdom: 4 },
    bonus: { attack: 6 },
    range: 4,
    cantMoveAndShoot: true,
  },
  mortar: {
    name: 'Mortar',
    slot: 'weapon',
    price: 10_000,
    needs: { wisdom: 5 },
    bonus: { attack: 7 },
    attackStat: 'wisdom',
    range: 10,
    minRange: 5,
    cantMoveAndShoot: true,
    arcs: true,
    noDodge: true,
  },
  'oak-staff': { name: 'Oak staff', slot: 'weapon', price: 2_000, needs: { intelligence: 3 }, bonus: { spellPower: 3 } },
  'holy-mace': {
    name: 'Holy mace',
    slot: 'weapon',
    price: 3_000,
    needs: { faith: 3, strength: 2 },
    bonus: { attack: 2, miraclePower: 2 },
  },
  'great-axe': { name: 'Great axe', slot: 'weapon', price: 8_000, needs: { strength: 6 }, bonus: { attack: 7 } },
  // Cloth armor
  'padded-vest': { name: 'Padded vest', slot: 'armor', price: 500, needs: {}, bonus: { armor: 1 } },
  'mage-robe': { name: 'Mage robe', slot: 'armor', price: 3_000, needs: { wisdom: 3 }, bonus: { armor: 1, spellPower: 2 } },
  'cleric-robes': clothThatRaises('Cleric robes', 'faith', 3_000),
  'scholar-robes': clothThatRaises('Scholar robes', 'intelligence', 3_000),
  'combat-suit': clothThatRaises('Combat suit', 'agility', 3_000),
  // Light, medium and heavy armor
  'leather-armor': armorOfWeight('Leather armor', 'light', 2_500, 2),
  'chain-mail': armorOfWeight('Chain mail', 'medium', 6_000, 4),
  'plate-armor': armorOfWeight('Plate armor', 'heavy', 15_000, 7),
} satisfies Record<string, GearInfo>

export type GearId = keyof typeof GEAR

/** Every item id, in the order the armory lists them. */
export const GEAR_IDS = Object.keys(GEAR) as GearId[]

/** What one adventurer is wearing: an item id per slot, or null for an empty slot. */
export type EquippedGear = Record<GearSlot, GearId | null>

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
  const needs = Object.entries(gearInfo(id).needs) as [StatName, number][]
  return needs.every(([stat, lowest]) => adventurer.stats[stat] >= lowest)
}

/** One kind of bonus from everything the adventurer is wearing, added up. */
export function gearBonus(adventurer: Adventurer, kind: BonusKind): number {
  return equippedItems(adventurer).reduce((total, id) => total + (gearInfo(id).bonus[kind] ?? 0), 0)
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
  for (const id of equippedItems(adventurer)) {
    const info = gearInfo(id)
    for (const name of STAT_NAMES) stats[name] += info.statBonus?.[name] ?? 0
    if (info.weight) stats.agility -= armorAgilityCost(info.weight)
  }
  for (const name of STAT_NAMES) stats[name] = Math.max(0, stats[name])
  return stats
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
  }
}

/** The ids of what's in the adventurer's slots, skipping empty ones. */
export function equippedItems(adventurer: Adventurer): GearId[] {
  return Object.values(adventurer.gear).filter((id): id is GearId => id !== null)
}

/** A short line like "+3 attack, +1 armor, can parry" for showing what an item does. */
export function describeBonus(id: GearId): string {
  const info = gearInfo(id)
  return [...bonusParts(info), ...statBonusParts(info), ...ruleParts(info)].join(', ')
}

/** "+3 attack", "+1 armor" and so on. */
function bonusParts(info: GearInfo): string[] {
  const labels: Record<BonusKind, string> = {
    attack: 'attack',
    spellPower: 'spell power',
    miraclePower: 'miracle power',
    armor: 'armor',
  }
  const bonuses = Object.entries(info.bonus) as [BonusKind, number][]
  return bonuses.map(([kind, amount]) => `+${amount} ${labels[kind]}`)
}

/** "+2 Faith" and so on, for robes and suits. */
function statBonusParts(info: GearInfo): string[] {
  const raised = Object.entries(info.statBonus ?? {}) as [StatName, number][]
  return raised.map(([stat, amount]) => `+${amount} ${STAT_INFO[stat].label}`)
}

/** The special rules, in a few words each. */
function ruleParts(info: GearInfo): string[] {
  const parts: string[] = []
  if (info.weight) parts.push(`${info.weight} armor, -${armorAgilityCost(info.weight)} Agility`)
  if (info.attackStat && info.attackStat !== 'strength') parts.push(`hits with ${STAT_INFO[info.attackStat].label}`)
  if (info.range && info.range > 1) parts.push(info.minRange ? `range ${info.minRange} to ${info.range}` : `range ${info.range}`)
  if (info.arcs) parts.push('fires over mountains')
  if (info.parries) parts.push('can parry')
  if (info.cantMoveAndShoot) parts.push("can't move and shoot")
  if (info.noDodge) parts.push('no dodging while held')
  return parts
}
