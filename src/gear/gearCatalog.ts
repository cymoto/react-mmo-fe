/**
 * The gear catalog: every item the armory sells, and small helpers to look them up.
 *
 * The items themselves are written in the config files src/config/weapons.ts
 * and src/config/armor.ts. This file joins them into one list (GEAR) and
 * answers simple questions about one item: is this a real item, what does it
 * cost, which slot does it go in, can this adventurer equip it.
 */
import type { Adventurer } from '../heroes/adventurers'
import { ARMOR, ARMOR_WEIGHTS } from '../config/armor'
import { WEAPONS } from '../config/weapons'
import { meetsStatNeeds } from '../heroes/stats'
import { statsWithAmulet } from './amulets'
import type { ArmorWeight, EquipSlot, GearId, GearInfo } from './gear'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ARMOR_WEIGHTS }

/** Every item the armory sells, by id: the weapons, then the armor (see src/config/weapons.ts and armor.ts). */
export const GEAR = { ...WEAPONS, ...ARMOR }

/** Every item id, in the order the armory lists them. */
export const GEAR_IDS = Object.keys(GEAR) as GearId[]

/** Every slot, in the order the rules go through them: the weapon, then the armor. */
export const EQUIP_SLOTS: readonly EquipSlot[] = ['weapon', 'armor']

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

/**
 * True if every stat the item needs is high enough on this adventurer: their own stats
 * plus their amulet's points (but not what robes raise or armor takes away).
 */
export function meetsNeeds(adventurer: Adventurer, id: GearId): boolean {
  return meetsStatNeeds(statsWithAmulet(adventurer), gearInfo(id).needs)
}

/** How much Agility armor of this weight takes away while worn. */
export function armorAgilityCost(weight: ArmorWeight): number {
  return ARMOR_WEIGHTS[weight].agilityCost
}
