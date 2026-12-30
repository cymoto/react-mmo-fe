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
import type { SupplyKind } from '../map/resources'

/**
 * Whether an item is used to help your own side ('defensive', like a potion) or to hurt
 * the other side ('offensive'). In battle a defensive item's range shows green and an
 * offensive one's red; the Bazaar and the Barracks show it as a small label (n).
 */
export type ItemTag = 'defensive' | 'offensive'

/**
 * Which of a unit's pools an item fills back up: HP (a potion), MP (a mana potion, for spells)
 * or Divinity (holy water, for miracles).
 */
export type ItemPool = 'hp' | 'mp' | 'divinity'

/** What one kind of item is: its name, what it costs, what it gives back and how far it reaches. */
export interface ItemConfig {
  name: string
  /** The words after the user's name on the fight card and in the log, like "uses a potion". */
  useWords: string
  /** Helps your side ('defensive') or hurts the other side ('offensive'). */
  tag: ItemTag
  /** One line for the shop and the Barracks, like "Heals 5 HP". */
  blurb: string
  /** The price: this many of one money tier (a potion is 1 gold). */
  price: { count: number; tier: MoneyTierId }
  /** A supply it also costs, taken from the kingdom's supplies (holy water takes reverence), or null for none. */
  supplyPrice: { count: number; kind: SupplyKind } | null
  /** Which pool it fills back up (see ItemPool). */
  restores: ItemPool
  /** How much of that pool it gives back. It never goes past the unit's most. */
  amount: number
  /** How far away the one it's used on can be: 0 is only yourself, 1 is yourself or someone right next to you. */
  range: number
}

/** Every item, by id, in the order the Bazaar lists them. */
export const ITEMS = {
  potion: {
    name: 'Potion',
    useWords: 'uses a potion',
    // n: potions are defensive.
    tag: 'defensive',
    blurb: 'Heals 5 HP, on yourself or someone right next to you',
    // n: 1 gold, heals 5, a range of 1 or self.
    price: { count: 1, tier: 'gold' },
    supplyPrice: null,
    restores: 'hp',
    amount: 5,
    range: 1,
  },
  holyWater: {
    name: 'Holy water',
    useWords: 'uses holy water',
    // n: defensive, like the potion.
    tag: 'defensive',
    blurb: 'Restores 5 Divinity, on yourself or someone right next to you',
    // n: 1 gold plus 10 reverence, restores 5 Divinity, a range of 1 or self.
    price: { count: 1, tier: 'gold' },
    supplyPrice: { count: 10, kind: 'reverence' },
    restores: 'divinity',
    amount: 5,
    range: 1,
  },
  manaPotion: {
    name: 'Mana potion',
    useWords: 'uses a mana potion',
    // n: defensive, like the potion.
    tag: 'defensive',
    blurb: 'Restores 5 MP, on yourself or someone right next to you',
    // n: 1 gold plus 10 magic crystals, restores 5 MP, a range of 1 or self.
    price: { count: 1, tier: 'gold' },
    supplyPrice: { count: 10, kind: 'crystals' },
    restores: 'mp',
    amount: 5,
    range: 1,
  },
} as const satisfies Record<string, ItemConfig>

/**
 * An enemy carrying potions (a pirate rifleman on deck) uses one, before it walks and shoots,
 * on an ally next to it (or itself) down to this share of its most HP or less (guess: half).
 */
export const AI_POTION_HP_SHARE = 0.5
