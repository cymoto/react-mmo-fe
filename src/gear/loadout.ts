/**
 * Loadout: how many of an item you own, as the Armory shows it.
 *
 * An item you own is either in the stash (nobody wearing it) or on an
 * adventurer. These helpers count both. (The Barracks gear picker's rules
 * are in slotPicker.ts.)
 */
import type { Adventurer } from '../heroes/adventurers'
import type { GameState } from '../core/gameState'
import { equippedItems, type GearId } from './gear'

/** How many of one item you own in all, and how many of those are being worn. */
export const gearCounts = (state: GameState, id: GearId): { owned: number; equipped: number } => {
  const inStash = countInStash(state, id)
  const equipped = wearersOf(state, id).length
  return { owned: inStash + equipped, equipped }
}

/** How many copies of the item are in the stash. */
export const countInStash = (state: GameState, id: GearId): number => {
  return state.stash.filter((item) => item === id).length
}

/** The adventurers wearing the item (in either slot). */
const wearersOf = (state: GameState, id: GearId): Adventurer[] => {
  return state.adventurers.filter((adventurer) => equippedItems(adventurer).includes(id))
}
