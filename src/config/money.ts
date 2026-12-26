/**
 * Money config: every kind of money in the game, smallest first.
 *
 * All money is counted in copper (see economy/money.ts). Each tier is worth
 * MONEY_STEP of the tier below it, so:
 *
 *   100 copper = 1 bronze, 100 bronze = 1 silver, 100 silver = 1 gold (the coins),
 *   100 gold = 1 onyx, 100 onyx = 1 amethyst, ... 100 alexandrite = 1 red diamond (the gems).
 *
 * n: "More money tiers": 15 gems above gold, in this order. A tier's place in
 * the list is how many steps up from copper it is: copper is 0, gold is 3,
 * red diamond is 18 (so 1 red diamond = 100^18 copper).
 *
 * To add a tier, add it to the end of the list (and draw its icon in
 * scripts/draw-money-art.mjs). Never reorder the list: that would change what
 * every price and save is worth.
 */

/** How many of one tier make one of the next tier up. */
export const MONEY_STEP = 100

/** How many tiers a money amount shows at once, biggest first (4 = like "gold silver bronze copper"). */
export const MONEY_TIERS_SHOWN = 4

/** A coin (round metal: copper to gold) or a gem (cut stone: onyx and up). */
export type MoneyKind = 'coin' | 'gem'

/** One tier of money: its id (used in code and art file names), the name players read, and whether it's a coin or a gem. */
export interface MoneyTier {
  id: string
  name: string
  kind: MoneyKind
}

/** Every tier, smallest first. `as const` keeps each id as its own exact text, so MoneyTierId below can list them. */
export const MONEY_TIERS = [
  { id: 'copper', name: 'copper', kind: 'coin' },
  { id: 'bronze', name: 'bronze', kind: 'coin' },
  { id: 'silver', name: 'silver', kind: 'coin' },
  { id: 'gold', name: 'gold', kind: 'coin' },
  { id: 'onyx', name: 'onyx', kind: 'gem' },
  { id: 'amethyst', name: 'amethyst', kind: 'gem' },
  { id: 'citrine', name: 'citrine', kind: 'gem' },
  { id: 'garnet', name: 'garnet', kind: 'gem' },
  { id: 'peridot', name: 'peridot', kind: 'gem' },
  { id: 'topaz', name: 'topaz', kind: 'gem' },
  { id: 'aquamarine', name: 'aquamarine', kind: 'gem' },
  { id: 'opal', name: 'opal', kind: 'gem' },
  { id: 'tanzanite', name: 'tanzanite', kind: 'gem' },
  { id: 'sapphire', name: 'sapphire', kind: 'gem' },
  { id: 'emerald', name: 'emerald', kind: 'gem' },
  { id: 'ruby', name: 'ruby', kind: 'gem' },
  { id: 'diamond', name: 'diamond', kind: 'gem' },
  { id: 'alexandrite', name: 'alexandrite', kind: 'gem' },
  { id: 'redDiamond', name: 'red diamond', kind: 'gem' },
] as const satisfies readonly MoneyTier[]

/** One entry of MONEY_TIERS, with its id as the exact text (so code knows 'sapphire' is a real tier). */
export type MoneyTierEntry = (typeof MONEY_TIERS)[number]

/** The id of one tier, like 'gold' or 'sapphire'. */
export type MoneyTierId = MoneyTierEntry['id']
