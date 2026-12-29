/**
 * The Bazaar: where items are bought (n). A bought item goes into the item stash
 * (state.itemStash), the bag of items no hero carries yet, until it's given to
 * someone in the Barracks (see inventory.ts).
 *
 * Like every rule, it takes the game state and gives back a new one, never changing the old one.
 */
import type { BuyItemAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { canAfford, pay } from '../economy/wallet'
import { isItemId, itemPrice, withMore } from './items'

/** Buys one item into the item stash. Nothing changes for a made-up item or when the player can't pay. */
export const buyItem = (state: GameState, action: BuyItemAction): GameState => {
  if (!isItemId(action.item)) return state
  const price = itemPrice(action.item)
  if (!canAfford(state, price)) return state
  return { ...pay(state, price), itemStash: withMore(state.itemStash, action.item) }
}
