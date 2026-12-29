/**
 * Actions for items (see items/): buying them at the Bazaar, and giving them to a hero
 * or taking them back in the Barracks. (Using one in battle is a battle command: useItem
 * in battleActions.ts.)
 */

/** Buy one item at the Bazaar. It goes into the item stash until it's given to someone. */
export interface BuyItemAction {
  type: 'buyItem'
  /** The item's id, like "potion". */
  item: string
  player: string
}

/** Give one item from the item stash to an adventurer to carry. */
export interface GiveItemAction {
  type: 'giveItem'
  adventurer: string
  item: string
  player: string
}

/** Take one item an adventurer carries back into the item stash. */
export interface TakeItemAction {
  type: 'takeItem'
  adventurer: string
  item: string
  player: string
}
