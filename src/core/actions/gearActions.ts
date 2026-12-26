/**
 * Actions at the armory and on loadouts: buying gear, and putting it on and
 * taking it off. Amulets have actions of their own, since an amulet is a tier
 * and a spread of stat points rather than an item id.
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

/** Buy one amulet of a tier, paying in that tier (see gear/amuletShop.ts). It goes into the amulet stash. */
export interface BuyAmuletAction {
  type: 'buyAmulet'
  /** The amulet's tier, a money tier id like "gold" or "sapphire". */
  tier: string
  player: string
}

/** Put an amulet from the amulet stash on an adventurer, spreading its stat points. The amulet they wore goes back to the stash. */
export interface EquipAmuletAction {
  type: 'equipAmulet'
  adventurer: string
  tier: string
  /** Where its points go, like { strength: 2, faith: 1 }: whole numbers adding up to exactly the tier's points. */
  points: Partial<Record<string, number>>
  player: string
}

/** Spread the stat points of the amulet an adventurer wears again (free). */
export interface SetAmuletPointsAction {
  type: 'setAmuletPoints'
  adventurer: string
  points: Partial<Record<string, number>>
  player: string
}

/** Take an adventurer's amulet off and put it back in the amulet stash. */
export interface UnequipAmuletAction {
  type: 'unequipAmulet'
  adventurer: string
  player: string
}
