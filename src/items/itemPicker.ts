/**
 * The Barracks items picker: the rules behind it.
 *
 * Clicking a hero's Items slot opens a list of every item. For each one it shows how many
 * the hero carries and how many are spare, with two buttons:
 * - "Give one": hands them one from the item stash. With none spare it's "Buy and give"
 *   instead (buy one at the Bazaar's price, then hand it over), greyed out without the money (or the supply it also costs, like reverence for holy water).
 * - "Take one back": puts one of theirs back in the item stash, greyed out when they carry none.
 * Both are greyed out while the hero is away (see whyCantChangeItems in inventory.ts).
 * The real checks happen again in the rules (bazaar.ts and inventory.ts).
 */
import type { GameState } from '../core/gameState'
import type { Money } from '../economy/money'
import type { Adventurer } from '../heroes/adventurers'
import { whyCantBuy } from './bazaar'
import { carryingCount, whyCantChangeItems } from './inventory'
import { countOf, itemPrice, type ItemId } from './items'

/** One item's row in the picker, from this hero's point of view. */
export interface ItemOffer {
  item: ItemId
  /** How many the hero carries. */
  carrying: number
  /** How many are spare in the item stash. */
  spare: number
  /** What the give button does: hand over a spare one, or buy one first. */
  give: 'give' | 'buyAndGive'
  /** What Buy and give costs (the Bazaar's price). */
  price: Money
  /** Why the give button is greyed out, or null when it works. */
  giveReason: string | null
  /** Why the take back button is greyed out, or null when it works. */
  takeReason: string | null
}

/** The picker's row for one item (see ItemOffer). */
export const itemOffer = (state: GameState, hero: Adventurer, item: ItemId): ItemOffer => {
  const away = whyCantChangeItems(state, hero)
  const spare = countOf(state.itemStash, item)
  const carrying = carryingCount(hero, item)
  const give = spare > 0 ? 'give' : 'buyAndGive'
  const price = itemPrice(item)
  const broke = give === 'buyAndGive' ? whyCantBuy(state, item) : null
  return { item, carrying, spare, give, price, giveReason: away ?? broke, takeReason: away ?? (carrying > 0 ? null : 'Carries none') }
}
