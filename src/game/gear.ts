/**
 * Gear: weapons and armor sold at the armory.
 *
 * There are no classes, so any adventurer can use any item, as long as
 * their stats meet what the item needs (like "Strength 3").
 * Every adventurer has two slots: one weapon and one armor.
 *
 * All the items and numbers here are first guesses, easy to change.
 */
import type { Adventurer } from './adventurers'
import { priceAfterCharisma } from './charisma'
import type { GameState } from './gameState'
import type { StatName } from './stats'

export type GearSlot = 'weapon' | 'armor'

/** The kinds of bonus gear can give. Battles (a later phase) will use these. */
export type BonusKind = 'attack' | 'spellPower' | 'miraclePower' | 'armor'

export interface GearInfo {
  name: string
  slot: GearSlot
  /** The price in copper, before the Charisma discount. */
  price: number
  /** The lowest stats needed to equip it. A stat that isn't listed isn't needed. */
  needs: Partial<Record<StatName, number>>
  /** What it adds. "armor" adds to Toughness's cut to physical damage taken. */
  bonus: Partial<Record<BonusKind, number>>
}

/** Every item the armory sells, by id. */
export const GEAR = {
  'wooden-club': { name: 'Wooden club', slot: 'weapon', price: 500, needs: {}, bonus: { attack: 1 } },
  'short-sword': { name: 'Short sword', slot: 'weapon', price: 2_000, needs: { strength: 3 }, bonus: { attack: 3 } },
  'hunting-bow': { name: 'Hunting bow', slot: 'weapon', price: 2_000, needs: { agility: 3 }, bonus: { attack: 3 } },
  'oak-staff': { name: 'Oak staff', slot: 'weapon', price: 2_000, needs: { intelligence: 3 }, bonus: { spellPower: 3 } },
  'holy-mace': {
    name: 'Holy mace',
    slot: 'weapon',
    price: 3_000,
    needs: { faith: 3, strength: 2 },
    bonus: { attack: 2, miraclePower: 2 },
  },
  'great-axe': {
    name: 'Great axe',
    slot: 'weapon',
    price: 8_000,
    needs: { strength: 6, toughness: 4 },
    bonus: { attack: 7 },
  },
  'padded-vest': { name: 'Padded vest', slot: 'armor', price: 500, needs: {}, bonus: { armor: 1 } },
  'leather-armor': {
    name: 'Leather armor',
    slot: 'armor',
    price: 2_500,
    needs: { agility: 2, toughness: 2 },
    bonus: { armor: 2 },
  },
  'mage-robe': { name: 'Mage robe', slot: 'armor', price: 3_000, needs: { wisdom: 3 }, bonus: { armor: 1, spellPower: 2 } },
  'chain-mail': {
    name: 'Chain mail',
    slot: 'armor',
    price: 6_000,
    needs: { strength: 4, toughness: 4 },
    bonus: { armor: 4 },
  },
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

/** The item's price for this player, after their best Charisma discount. */
export function gearPrice(state: GameState, id: GearId): number {
  return priceAfterCharisma(state, gearInfo(id).price)
}

/** True if every stat the item needs is high enough on this adventurer. */
export function meetsNeeds(adventurer: Adventurer, id: GearId): boolean {
  const needs = Object.entries(gearInfo(id).needs) as [StatName, number][]
  return needs.every(([stat, lowest]) => adventurer.stats[stat] >= lowest)
}

/** One kind of bonus from everything the adventurer is wearing, added up. */
export function gearBonus(adventurer: Adventurer, kind: BonusKind): number {
  return equippedItems(adventurer).reduce((total, id) => total + (gearInfo(id).bonus[kind] ?? 0), 0)
}

/** How much physical damage gets cut: Toughness plus the armor bonus from gear. */
export function physicalDefense(adventurer: Adventurer): number {
  return adventurer.stats.toughness + gearBonus(adventurer, 'armor')
}

/** The ids of what's in the adventurer's slots, skipping empty ones. */
export function equippedItems(adventurer: Adventurer): GearId[] {
  return Object.values(adventurer.gear).filter((id): id is GearId => id !== null)
}

/** A short line like "+3 attack, +1 armor" for showing what an item does. */
export function describeBonus(id: GearId): string {
  const labels: Record<BonusKind, string> = {
    attack: 'attack',
    spellPower: 'spell power',
    miraclePower: 'miracle power',
    armor: 'armor',
  }
  const bonuses = Object.entries(gearInfo(id).bonus) as [BonusKind, number][]
  return bonuses.map(([kind, amount]) => `+${amount} ${labels[kind]}`).join(', ')
}
