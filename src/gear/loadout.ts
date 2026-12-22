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
import { equippedItems, GEAR_IDS, meetsNeeds, type EquipSlot, type GearId } from './gear'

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
  return GEAR_IDS.filter((id) => gearCounts(state, id).owned > 0).map((id) => loadoutItem(state, adventurer, id))
}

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
  if (adventurer.gear.weapon === id) return 'weapon'
  if (adventurer.gear.armor === id) return 'armor'
  if (adventurer.gear.secondary === id) return 'secondary'
  return null
}

/** How many copies of the item are in the stash. */
function countInStash(state: GameState, id: GearId): number {
  return state.stash.filter((item) => item === id).length
}

/** The adventurers wearing the item (in either slot). */
function wearersOf(state: GameState, id: GearId): Adventurer[] {
  return state.adventurers.filter((adventurer) => equippedItems(adventurer).includes(id))
}
