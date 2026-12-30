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
import { RESOURCE_LABELS } from '../map/resources'
import { isItemId, itemPrice, itemSupplyPrice, withMore, type ItemId } from './items'

/**
 * Buys one item into the item stash. Some items also cost a supply from the kingdom's supplies
 * (holy water takes reverence, a mana potion magic crystals). Nothing changes for a made-up item
 * or when the player can't pay all of it.
 */
export const buyItem = (state: GameState, action: BuyItemAction): GameState => {
  if (!isItemId(action.item) || whyCantBuy(state, action.item) !== null) return state
  const paid = paySupply(pay(state, itemPrice(action.item)), action.item)
  return { ...paid, itemStash: withMore(state.itemStash, action.item) }
}

/** Why the item can't be bought now ("Not enough money", "Not enough reverence"), or null when it can. */
export const whyCantBuy = (state: GameState, item: ItemId): string | null => {
  if (!canAfford(state, itemPrice(item))) return 'Not enough money'
  const supply = itemSupplyPrice(item)
  if (supply && state.map.supplies[supply.kind] < supply.count) return `Not enough ${RESOURCE_LABELS[supply.kind].toLowerCase()}`
  return null
}

/** The state with the item's supply price (if it has one) taken out of the kingdom's supplies. Check whyCantBuy first: this doesn't. */
const paySupply = (state: GameState, item: ItemId): GameState => {
  const supply = itemSupplyPrice(item)
  if (!supply) return state
  const supplies = { ...state.map.supplies, [supply.kind]: state.map.supplies[supply.kind] - supply.count }
  return { ...state, map: { ...state.map, supplies } }
}
