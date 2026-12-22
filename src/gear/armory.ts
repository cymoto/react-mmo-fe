/**
 * The armory's rules: buying gear, and putting it on or taking it off adventurers.
 *
 * Bought items go into the stash (state.stash), a shared bag of items nobody
 * is wearing. Equipping moves an item from the stash onto an adventurer, and
 * whatever they wore in that slot goes back into the stash. A weapon can also
 * go in the secondary slot, to switch to in battle. Only secondary weapons (small,
 * weak ones like a parrying knife) go there, and they can't be the main weapon.
 */
import type { BuyGearAction, EquipGearAction, UnequipGearAction } from '../core/actions'
import { findAdventurer, replaceAdventurer, type Adventurer } from '../heroes/adventurers'
import type { GameState } from '../core/gameState'
import { gearInfo, gearPrice, isGearId, meetsNeeds, type EquipSlot, type GearId } from './gear'

/** Every slot, the secondary weapon included. */
const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'armor', 'secondary']

function isEquipSlot(slot: string): slot is EquipSlot {
  return (EQUIP_SLOTS as string[]).includes(slot)
}

/** Buys one item into the stash. Nothing changes if the item doesn't exist or the player can't pay. */
export function buyGear(state: GameState, action: BuyGearAction): GameState {
  if (!isGearId(action.item)) return state
  const price = gearPrice(action.item)
  if (state.copper < price) return state
  return { ...state, copper: state.copper - price, stash: [...state.stash, action.item] }
}

/**
 * Moves an item from the stash onto an adventurer. Nothing changes if the item
 * isn't in the stash, the adventurer isn't on the roster, or their stats are too low.
 */
export function equipGear(state: GameState, action: EquipGearAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  const item = action.item
  if (!adventurer || !isGearId(item) || !state.stash.includes(item) || !meetsNeeds(adventurer, item)) {
    return state
  }
  // Each item goes only in its own slot: a secondary weapon in the secondary slot, never the main one, and the other way round.
  const slot: EquipSlot = gearInfo(item).slot
  if (action.slot !== undefined && action.slot !== slot) return state
  const replaced = adventurer.gear[slot] ?? null
  const stash = removeOne(state.stash, item)
  return {
    ...state,
    adventurers: replaceAdventurer(state.adventurers, { ...adventurer, gear: { ...adventurer.gear, [slot]: item } }),
    stash: replaced ? [...stash, replaced] : stash,
  }
}

/** Takes the item out of one slot and puts it back in the stash. Nothing changes if the slot is empty. */
export function unequipGear(state: GameState, action: UnequipGearAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isEquipSlot(action.slot) || !adventurer.gear[action.slot]) return state
  return takeOff(state, adventurer, [action.slot])
}

/**
 * Takes off any gear the adventurer's stats no longer meet (after a respec or
 * switching deities lowers a stat) and puts it back in the stash.
 */
export function takeOffUnusableGear(state: GameState, adventurer: Adventurer): GameState {
  const slots = EQUIP_SLOTS.filter((slot) => {
    const item = adventurer.gear[slot] ?? null
    return item !== null && !meetsNeeds(adventurer, item)
  })
  return slots.length === 0 ? state : takeOff(state, adventurer, slots)
}

/** Empties the given slots and puts their items back in the stash. */
function takeOff(state: GameState, adventurer: Adventurer, slots: EquipSlot[]): GameState {
  const removed: GearId[] = []
  const gear = { ...adventurer.gear }
  for (const slot of slots) {
    const item = gear[slot] ?? null
    if (item) removed.push(item)
    gear[slot] = null
  }
  return {
    ...state,
    adventurers: replaceAdventurer(state.adventurers, { ...adventurer, gear }),
    stash: [...state.stash, ...removed],
  }
}

/** The list with the first copy of this item taken out (there can be more than one). */
function removeOne(stash: readonly GearId[], item: GearId): GearId[] {
  const index = stash.indexOf(item)
  return [...stash.slice(0, index), ...stash.slice(index + 1)]
}

/** Everything an adventurer is wearing goes back in the stash (used when they're dismissed). */
export function returnAllGear(state: GameState, adventurer: Adventurer): GameState {
  return takeOff(state, adventurer, EQUIP_SLOTS)
}
