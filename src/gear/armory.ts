/**
 * The armory's rules: buying gear, and putting it on or taking it off adventurers.
 *
 * Bought items go into the stash (state.stash), a shared bag of items nobody
 * is wearing. Equipping moves an item from the stash onto an adventurer, and
 * whatever they wore in that slot goes back into the stash. Everyone has one
 * weapon slot and one armor slot.
 *
 * Every rule here takes the game state and gives back a new one (it never
 * changes the old one), so the same action on the same state always gives the same result.
 */
import type { BuyGearAction, EquipGearAction, UnequipGearAction } from '../core/actions'
import { findAdventurer, saveAdventurer, type Adventurer } from '../heroes/adventurers'
import type { GameState } from '../core/gameState'
import { EQUIP_SLOTS, gearInfo, gearPrice, isEquipSlot, isGearId, meetsNeeds, type EquipSlot, type GearId } from './gear'
import { canAfford, pay } from '../economy/wallet'
import { wornAmulet } from './amulets'
import { removeOne } from './stash'
import { hasUniqueGear } from '../uniqueHeroes/uniqueGear'

/** Buys one item into the stash. Nothing changes if the item doesn't exist or the player can't pay. */
export const buyGear = (state: GameState, action: BuyGearAction): GameState => {
  if (!isGearId(action.item)) return state
  const price = gearPrice(action.item)
  if (!canAfford(state, price)) return state
  return { ...pay(state, price), stash: [...state.stash, action.item] }
}

/**
 * Moves an item from the stash onto an adventurer. Nothing changes if the item
 * isn't in the stash, the adventurer isn't on the roster, their stats are too low,
 * or the action names a slot the item doesn't go in. A unique hero (like Noelani) only ever wears
 * their own gear (see src/uniqueHeroes/uniqueGear.ts), so they're turned away too.
 */
export const equipGear = (state: GameState, action: EquipGearAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  const item = action.item
  if (!adventurer || hasUniqueGear(adventurer) || !isGearId(item) || !canEquipFromStash(state, adventurer, item)) return state
  if (!isItemsOwnSlot(item, action.slot)) return state
  return putOn(state, adventurer, gearInfo(item).slot, item)
}

/** True if a copy of the item is in the stash and the adventurer's stats meet its needs. */
const canEquipFromStash = (state: GameState, adventurer: Adventurer, item: GearId): boolean => {
  return state.stash.includes(item) && meetsNeeds(adventurer, item)
}

/**
 * Each item goes only in its own slot: a weapon in the weapon slot, armor in the
 * armor slot. The action may leave the slot out (undefined), which is fine; if it
 * names one, it has to be the item's own.
 */
const isItemsOwnSlot = (item: GearId, slot: EquipSlot | undefined): boolean => {
  return slot === undefined || slot === gearInfo(item).slot
}

/** Puts the item (taken out of the stash) in the slot, and whatever was there before goes back in the stash. */
const putOn = (state: GameState, adventurer: Adventurer, slot: EquipSlot, item: GearId): GameState => {
  const replaced = adventurer.gear[slot]
  const stash = removeOne(state.stash, item)
  const dressed = { ...adventurer, gear: { ...adventurer.gear, [slot]: item } }
  return { ...saveAdventurer(state, dressed), stash: replaced ? [...stash, replaced] : stash }
}

/** Takes the item out of one slot and puts it back in the stash. Nothing changes if the slot is empty. */
export const unequipGear = (state: GameState, action: UnequipGearAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isEquipSlot(action.slot) || !adventurer.gear[action.slot]) return state
  return takeOff(state, adventurer, [action.slot])
}

/**
 * Takes off any gear the adventurer's stats no longer meet (after a respec or
 * switching deities lowers a stat) and puts it back in the stash.
 */
export const takeOffUnusableGear = (state: GameState, adventurer: Adventurer): GameState => {
  const slots = slotsWithUnusableGear(adventurer)
  return slots.length === 0 ? state : takeOff(state, adventurer, slots)
}

/** The slots holding an item the adventurer's stats are too low for. */
const slotsWithUnusableGear = (adventurer: Adventurer): EquipSlot[] => {
  return EQUIP_SLOTS.filter((slot) => {
    const item = adventurer.gear[slot]
    return item !== null && !meetsNeeds(adventurer, item)
  })
}

/** Everything an adventurer is wearing goes back in the stash, their amulet too (used when they're dismissed). */
export const returnAllGear = (state: GameState, adventurer: Adventurer): GameState => {
  const unarmed = takeOff(state, adventurer, EQUIP_SLOTS)
  return returnAmulet(unarmed, findAdventurer(unarmed.adventurers, adventurer.id) ?? adventurer)
}

/** The hero's amulet (if any) back in the amulet stash and their amulet slot empty (see amuletShop.ts). */
export const returnAmulet = (state: GameState, hero: Adventurer): GameState => {
  const amulet = wornAmulet(hero)
  if (!amulet) return state
  const bare = { ...hero, gear: { ...hero.gear, amulet: null } }
  return { ...saveAdventurer(state, bare), amuletStash: [...state.amuletStash, amulet.tier] }
}

/** Empties the given slots and puts their items back in the stash, in the order of the slots. */
const takeOff = (state: GameState, adventurer: Adventurer, slots: readonly EquipSlot[]): GameState => {
  const removed: GearId[] = []
  const gear = { ...adventurer.gear }
  for (const slot of slots) {
    const item = gear[slot]
    if (item) removed.push(item)
    gear[slot] = null
  }
  return { ...saveAdventurer(state, { ...adventurer, gear }), stash: [...state.stash, ...removed] }
}
