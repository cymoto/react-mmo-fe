/**
 * Item config: every number the usable items use (src/items/). Change a number here
 * and the rules and screens pick it up.
 *
 * n's plan (Dec 29): usable items are bought at the Bazaar, given to heroes in the
 * Barracks (as many as you like), and used in battle from the action menu's Item
 * choice. Using one doesn't end the hero's turn, so they can still walk back or attack.
 * A used item is gone for good; the ones not used stay with the hero after the battle.
 *
 * Numbers marked "n" are n's; every other number is a first guess (marked "guess").
 */
import type { MoneyTierId } from './money'

/**
 * Whether an item is used to help your own side ('defensive', like a potion) or to hurt
 * the other side ('offensive'). In battle a defensive item's range shows green and an
 * offensive one's red; the Bazaar and the Barracks show it as a small label (n).
 */
export type ItemTag = 'defensive' | 'offensive'

/** What one kind of item is: its name, what it costs, how much HP it gives back and how far it reaches. */
export interface ItemConfig {
  name: string
  /** Helps your side ('defensive') or hurts the other side ('offensive'). */
  tag: ItemTag
  /** One line for the shop and the Barracks, like "Heals 5 HP". */
  blurb: string
  /** The price: this many of one money tier (a potion is 1 gold). */
  price: { count: number; tier: MoneyTierId }
  /** How much HP it gives back. It never heals past the unit's most HP. */
  heal: number
  /** How far away the one it's used on can be: 0 is only yourself, 1 is yourself or someone right next to you. */
  range: number
}

/** Every item, by id. For now there's only the potion (n). */
export const ITEMS = {
  potion: {
    name: 'Potion',
    // n: potions are defensive.
    tag: 'defensive',
    blurb: 'Heals 5 HP, on yourself or someone right next to you',
    // n: 1 gold, heals 5, a range of 1 or self.
    price: { count: 1, tier: 'gold' },
    heal: 5,
    range: 1,
  },
} as const satisfies Record<string, ItemConfig>

/**
 * An enemy carrying potions (a pirate rifleman on deck) uses one, before it walks and shoots,
 * on an ally next to it (or itself) down to this share of its most HP or less (guess: half).
 */
export const AI_POTION_HP_SHARE = 0.5
