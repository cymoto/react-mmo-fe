/**
 * Loadout: what the Armory and Loadout screens show about the items you own.
 *
 * An item you own is either in the stash (nobody wearing it) or on an
 * adventurer. These helpers count both, and list your items from one
 * adventurer's point of view: can they use it, is a spare free to put on,
 * and are they (or others) already wearing it.
 */
import type { Adventurer } from '../heroes/adventurers'
import type { GameState } from '../core/gameState'
import { EQUIP_SLOTS, equippedItems, GEAR_IDS, meetsNeeds, type EquipSlot, type GearId } from './gear'

/** How many of one item you own in all, and how many of those are being worn. */
export function gearCounts(state: GameState, id: GearId): { owned: number; equipped: number } {
  const inStash = countInStash(state, id)
  const equipped = wearersOf(state, id).length
  return { owned: inStash + equipped, equipped }
}

/** One owned item, as the Loadout page shows it for one adventurer. */
export interface LoadoutItem {
  id: GearId
  /** True if their stats meet the item's needs. The page greys out items they can't use. */
  canUse: boolean
  /** Copies in the stash, free to put on. */
  spare: number
  /** True if this adventurer is wearing it now. */
  wornByThem: boolean
  /** Names of other adventurers wearing a copy. */
  wornByOthers: string[]
  /** The slot they have it in (weapon, armor or secondary), or null. */
  wornIn: EquipSlot | null
}

/** Every kind of item you own (in the stash or worn by anyone), once each, in the armory's order. */
export function loadoutItems(state: GameState, adventurer: Adventurer): LoadoutItem[] {
  return GEAR_IDS.filter((id) => isOwned(state, id)).map((id) => loadoutItem(state, adventurer, id))
}

/** True if at least one copy is in the stash or on someone. */
function isOwned(state: GameState, id: GearId): boolean {
  return gearCounts(state, id).owned > 0
}

/** One owned item from this adventurer's point of view (see LoadoutItem above). */
function loadoutItem(state: GameState, adventurer: Adventurer, id: GearId): LoadoutItem {
  const others = wearersOf(state, id).filter((wearer) => wearer.id !== adventurer.id)
  return {
    id,
    canUse: meetsNeeds(adventurer, id),
    spare: countInStash(state, id),
    wornByThem: equippedItems(adventurer).includes(id),
    wornByOthers: others.map((wearer) => wearer.name),
    wornIn: slotHolding(adventurer, id),
  }
}

/** Which of the adventurer's slots holds this item, or null. */
function slotHolding(adventurer: Adventurer, id: GearId): EquipSlot | null {
  return EQUIP_SLOTS.find((slot) => adventurer.gear[slot] === id) ?? null
}

/** How many copies of the item are in the stash. */
function countInStash(state: GameState, id: GearId): number {
  return state.stash.filter((item) => item === id).length
}

/** The adventurers wearing the item (in any slot, the secondary one too). */
function wearersOf(state: GameState, id: GearId): Adventurer[] {
  return state.adventurers.filter((adventurer) => equippedItems(adventurer).includes(id))
}
