/**
 * Encyclopedia entries for the usable items (the potion, holy water, the mana potion): what
 * each does, what it costs at the Bazaar, and how items are used. Every number comes from
 * src/config/items.ts; the rules are in src/items/.
 */
import { ITEMS, type ItemConfig } from '../config/items'
import { moneyOf } from '../economy/money'
import { ITEM_IDS, type ItemId } from '../items/items'
import { RESOURCE_LABELS } from '../map/resources'
import { priceFact, type InfoEntry } from './infoEntry'

/** The line under the section's heading. */
export const ITEMS_INTRO =
  'Bought at the Bazaar and handed to heroes in the Barracks, as many as you like. In battle a hero uses one from the action menu’s Item choice, which doesn’t end their turn. A used item is gone; the rest stay with the hero after the battle.'

/** The id of an item's entry, like "item-potion". */
export const itemEntryId = (id: ItemId): string => {
  return `item-${id}`
}

/** Every item, in the Bazaar's order. */
export const itemEntries = (): InfoEntry[] => {
  return ITEM_IDS.map(itemEntry)
}

/** One item: what it does, whether it helps your side, and its price. */
export const itemEntry = (id: ItemId): InfoEntry => {
  const item: ItemConfig = ITEMS[id]
  return { id: itemEntryId(id), name: item.name, facts: [item.blurb, tagLine(item), priceLine(item)] }
}

/** "Defensive: used on your own side" or "Offensive: used on the enemy". */
const tagLine = (item: ItemConfig): string => {
  return item.tag === 'defensive' ? 'Defensive: used on your own side' : 'Offensive: used on the enemy'
}

/** "Price: 1 gold", with "and 10 reverence" for an item that also takes a supply. */
const priceLine = (item: ItemConfig): string => {
  const money = priceFact(moneyOf(item.price.count, item.price.tier))
  const supply = item.supplyPrice ? ` and ${item.supplyPrice.count} ${RESOURCE_LABELS[item.supplyPrice.kind].toLowerCase()}` : ''
  return money + supply
}
