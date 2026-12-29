/**
 * The gear catalog: every item the armory sells, and small helpers to look them up.
 *
 * The items themselves are written in the config files src/config/weapons.ts
 * and src/config/armor.ts. This file joins them into one list (GEAR) and
 * answers simple questions about one item: is this a real item, what does it
 * cost, which slot does it go in, can this adventurer equip it.
 *
 * Every question takes an item id with its tier ("plate-armor@sapphire", see
 * gearTiers.ts) and answers for that tier; a plain id is the Copper tier.
 */
import type { Adventurer } from '../heroes/adventurers'
import { ARMOR, ARMOR_WEIGHTS } from '../config/armor'
import { WEAPONS } from '../config/weapons'
import { meetsStatNeeds } from '../heroes/stats'
import { toMoney, type Money } from '../economy/money'
import { splitTier, tieredGearId, tiersOf, withTier, type GearTierId } from './gearTiers'
import type { ArmorWeight, BaseGearId, EquipSlot, GearId, GearInfo } from './gear'
import { statsWithAmulet } from './amulets'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ARMOR_WEIGHTS }

/** Every item the armory sells, by id: the weapons, then the armor (see src/config/weapons.ts and armor.ts). */
export const GEAR = { ...WEAPONS, ...ARMOR }

/** Every item's plain id (its Copper tier), in the order the armory lists them. */
export const GEAR_IDS = Object.keys(GEAR) as BaseGearId[]

/** Every slot, in the order the rules go through them: the weapon, then the armor. */
export const EQUIP_SLOTS: readonly EquipSlot[] = ['weapon', 'armor']

/** True if the text is the name of a slot. Actions come in as plain data, so the rules check. */
export const isEquipSlot = (slot: string): slot is EquipSlot => {
  return (EQUIP_SLOTS as readonly string[]).includes(slot)
}

/**
 * True if the text is the id of a real item in a tier it comes in, like
 * "short-sword" or "short-sword@gold" (but not "wooden-club@gold": clubs are
 * Copper only). Actions come in as plain data, so the rules check.
 */
export const isGearId = (id: string): id is GearId => {
  const parts = splitTier(id)
  return parts !== null && parts.base in GEAR && tiersOf(parts.base).includes(parts.tier)
}

/** Looks up an item's details in its tier (see withTier in gearTiers.ts). */
export const gearInfo = (id: GearId): GearInfo => {
  const { base, tier } = splitTier(id) ?? { base: id, tier: 'copper' }
  return withTier(GEAR[base as BaseGearId] as GearInfo, tier)
}

/** The item's price in copper, as Money (a BigInt), since a high tier costs more than a number can hold. */
export const gearPrice = (id: GearId): Money => {
  return toMoney(gearInfo(id).price)
}

/** The item's plain id, without its tier: "plate-armor@sapphire" is "plate-armor". */
export const baseGearId = (id: GearId): BaseGearId => {
  return (splitTier(id)?.base ?? id) as BaseGearId
}

/** The item's tier: "plate-armor@sapphire" is Sapphire, and a plain id is Copper. */
export const gearTier = (id: GearId): GearTierId => {
  return splitTier(id)?.tier ?? 'copper'
}

/** The id of an item in a tier, like ('plate-armor', 'sapphire') to "plate-armor@sapphire". */
export const gearInTier = (base: BaseGearId, tier: GearTierId): GearId => {
  return tieredGearId(base, tier) as GearId
}

/** The items (by plain id) that come in this tier, as that tier's ids. Clubs only show up for Copper. */
export const itemsInTier = (bases: readonly BaseGearId[], tier: GearTierId): GearId[] => {
  return bases.filter((base) => tiersOf(base).includes(tier)).map((base) => gearInTier(base, tier))
}

/**
 * True if every stat the item needs is high enough on this adventurer: their own stats
 * plus their amulet's points (but not what robes raise or armor takes away).
 */
export const meetsNeeds = (adventurer: Adventurer, id: GearId): boolean => {
  return meetsStatNeeds(statsWithAmulet(adventurer), gearInfo(id).needs)
}

/** How much Agility armor of this weight takes away while worn. */
export const armorAgilityCost = (weight: ArmorWeight): number => {
  return ARMOR_WEIGHTS[weight].agilityCost
}
