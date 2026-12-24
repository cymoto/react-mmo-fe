/**
 * Actions at the armory and on loadouts: buying gear, and putting it on and
 * taking it off.
 */
import type { EquipSlot } from '../../gear/gear'

/** Buy one item at the armory. It goes into the stash until someone equips it. */
export interface BuyGearAction {
  type: 'buyGear'
  /** The item's id from gear.ts, like "short-sword". */
  item: string
  player: string
}

/** Put an item from the stash on an adventurer. What they wore in that slot goes back to the stash. */
export interface EquipGearAction {
  type: 'equipGear'
  adventurer: string
  item: string
  /** The slot to put it in. Left out, it goes in its own slot; naming any other slot is refused. */
  slot?: EquipSlot
  player: string
}

/** Take an item off an adventurer and put it back in the stash. */
export interface UnequipGearAction {
  type: 'unequipGear'
  adventurer: string
  slot: EquipSlot
  player: string
}
