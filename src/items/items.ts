/**
 * Items: things a hero carries and uses up in battle, like a potion. (Not to be
 * confused with gear, which is worn and never used up; see src/gear/.)
 *
 * A bag of items is plain data: how many of each item, like { potion: 3 }. An item
 * that isn't there counts as none, and one whose count drops to 0 is taken out of
 * the bag, so saves stay small. The same kind of bag is used for:
 * - the items bought at the Bazaar that nobody carries yet (state.itemStash),
 * - what each hero carries (Adventurer.items), with no limit on how many (n),
 * - what a unit carries in battle (BattleUnit.items).
 *
 * The items are the potion (heals HP), holy water (restores Divinity, for miracles) and the
 * mana potion (restores MP, for spells). The numbers (prices, how much each gives back)
 * live in src/config/items.ts.
 */
import { ITEMS, type ItemConfig, type ItemTag } from '../config/items'
import { moneyOf, type Money } from '../economy/money'
import { RESOURCE_LABELS } from '../map/resources'

/** An item's id, like 'potion' (one of the keys of ITEMS). */
export type ItemId = keyof typeof ITEMS

/** How many of each item, like { potion: 3 }. An item left out means none. */
export type ItemBag = Partial<Record<ItemId, number>>

/** One line of a bag: an item and how many of it. */
export interface BagLine {
  item: ItemId
  count: number
}

/** Every item id, in the order the shop and the menus list them. */
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[]

// ---------------------------------------------------------------------------
// One item
// ---------------------------------------------------------------------------

/** True if the text is a real item id. Actions come in as plain data, so the rules check. */
export const isItemId = (text: unknown): text is ItemId => {
  // Object.hasOwn so "toString" (which every object has built in) doesn't count as an item.
  return typeof text === 'string' && Object.hasOwn(ITEMS, text)
}

/**
 * Everything the config says about the item, as the general ItemConfig shape. (ITEMS itself
 * keeps each item's exact values, so reading a field like supplyPrice through this is simpler.)
 */
export const itemConfig = (item: ItemId): ItemConfig => {
  return ITEMS[item]
}

/** The item's name players read, like "Potion". */
export const itemName = (item: ItemId): string => {
  return ITEMS[item].name
}

/** Whether the item helps your side ('defensive') or hurts the other side ('offensive'). */
export const itemTag = (item: ItemId): ItemTag => {
  return ITEMS[item].tag
}

/** The tag as the Bazaar and the Barracks show it: "Defensive" or "Offensive". */
export const itemTagLabel = (item: ItemId): string => {
  return itemTag(item) === 'defensive' ? 'Defensive' : 'Offensive'
}

/** The colour of an item's range on the battle board: green for a defensive item, red for an offensive one (n). */
export const itemRangeColour = (tag: ItemTag): 'green' | 'red' => {
  return tag === 'defensive' ? 'green' : 'red'
}

/** What one of the item costs at the Bazaar. */
export const itemPrice = (item: ItemId): Money => {
  const { count, tier } = ITEMS[item].price
  return moneyOf(count, tier)
}

/** The supply the item also costs from the kingdom's supplies, like 10 reverence for holy water, or null when it costs only money. */
export const itemSupplyPrice = (item: ItemId): ItemConfig['supplyPrice'] => {
  return itemConfig(item).supplyPrice
}

/** The supply price in words, like "10 reverence", or null when the item costs only money. The Bazaar and the Barracks show it beside the money. */
export const itemSupplyText = (item: ItemId): string | null => {
  const supply = itemSupplyPrice(item)
  return supply ? `${supply.count} ${RESOURCE_LABELS[supply.kind].toLowerCase()}` : null
}

// ---------------------------------------------------------------------------
// A bag of items
// ---------------------------------------------------------------------------

/** How many of the item are in the bag (0 when it isn't there, or there's no bag at all). */
export const countOf = (bag: ItemBag | undefined, item: ItemId): number => {
  return bag?.[item] ?? 0
}

/** The bag with `count` more of the item (1 more when left out). The old bag isn't changed. */
export const withMore = (bag: ItemBag, item: ItemId, count = 1): ItemBag => {
  return { ...bag, [item]: countOf(bag, item) + count }
}

/** The bag with one fewer of the item; an item with none left is taken out. A bag without it comes back the same. */
export const withOneLess = (bag: ItemBag, item: ItemId): ItemBag => {
  const left = countOf(bag, item) - 1
  if (left > 0) return { ...bag, [item]: left }
  // Taking `item` out by name and keeping the rest ("...rest").
  const { [item]: _gone, ...rest } = bag
  return rest
}

/** What's in the bag, one line per item it holds, in the item list's order. */
export const bagLines = (bag: ItemBag | undefined): BagLine[] => {
  return ITEM_IDS.map((item) => ({ item, count: countOf(bag, item) })).filter((line) => line.count > 0)
}

/** The bag in words, like "Potion ×2", or "none" when it's empty. */
export const describeBag = (bag: ItemBag | undefined): string => {
  const lines = bagLines(bag)
  return lines.length > 0 ? lines.map((line) => `${itemName(line.item)} ×${line.count}`).join(', ') : 'none'
}
