/**
 * The Barracks amulet picker: the rules behind it.
 *
 * Clicking a hero's Amulet slot opens a picker that first asks for a kind (the four
 * metals, or the gems), then lists every tier of that kind. Each tier gets one offer:
 * they wear that tier already, Equip (a spare one is in the amulet stash), or Buy and
 * equip (none spare, so buy one first). Taking an offer opens the points spreader:
 * six stats with − and + buttons and the points left to place. Confirm is allowed
 * once every point is placed. The real checks happen again in the rules (amuletShop.ts).
 */
import { MONEY_TIERS, type MoneyKind } from '../config/money'
import type { GameState } from '../core/gameState'
import { canAfford } from '../economy/wallet'
import type { Money } from '../economy/money'
import type { Adventurer } from '../heroes/adventurers'
import type { StatName } from '../heroes/stats'
import { amuletPoints, amuletPrice, pointsSpent, withoutEmptyStats, wornAmulet, type AmuletPoints, type AmuletTier } from './amulets'

/** A kind of amulet the picker shows: metal (copper to gold, like the coins) or gem (onyx to red diamond). */
export interface AmuletKindChoice {
  id: MoneyKind
  title: string
}

/** The two kinds, in the order the picker shows them. */
export const AMULET_KINDS: readonly AmuletKindChoice[] = [
  { id: 'coin', title: 'Metal amulets' },
  { id: 'gem', title: 'Gem amulets' },
]

/** Every tier of one kind, cheapest first. */
export const tiersOfKind = (kind: MoneyKind): AmuletTier[] => {
  return MONEY_TIERS.filter((tier) => tier.kind === kind).map((tier) => tier.id)
}

/** The kind the picker opens on: the kind of the amulet they wear, or metal with none. */
export const startingAmuletKind = (adventurer: Adventurer): MoneyKind => {
  const amulet = wornAmulet(adventurer)
  return amulet ? kindOf(amulet.tier) : AMULET_KINDS[0].id
}

/** Whether a tier is a metal or a gem. */
const kindOf = (tier: AmuletTier): MoneyKind => {
  return MONEY_TIERS.find((each) => each.id === tier)?.kind ?? 'coin'
}

// ---------------------------------------------------------------------------
// One tier's offer
// ---------------------------------------------------------------------------

/** What the picker offers for one tier: worn already, Equip a spare one, or Buy and equip. */
export type AmuletChoice = 'wearing' | 'equip' | 'buyAndEquip'

/** One tier's row in the picker, from this hero's point of view. */
export interface AmuletOffer {
  tier: AmuletTier
  choice: AmuletChoice
  /** What Buy and equip costs (paid in the tier's own metal or gem). */
  price: Money
  /** Spare amulets of this tier in the amulet stash. */
  spare: number
  /** Why the button is greyed out, or null when it works. */
  reason: string | null
}

/** The picker's offer for one tier (see AmuletOffer). */
export const amuletOffer = (state: GameState, adventurer: Adventurer, tier: AmuletTier): AmuletOffer => {
  const spare = state.amuletStash.filter((each) => each === tier).length
  const choice = choiceFor(adventurer, tier, spare)
  const price = amuletPrice(tier)
  const reason = choice === 'buyAndEquip' && !canAfford(state, price) ? 'Not enough money' : null
  return { tier, choice, price, spare, reason }
}

/** Wearing that tier already, a spare one to put on, or nothing spare so it has to be bought. */
const choiceFor = (adventurer: Adventurer, tier: AmuletTier, spare: number): AmuletChoice => {
  if (wornAmulet(adventurer)?.tier === tier) return 'wearing'
  return spare > 0 ? 'equip' : 'buyAndEquip'
}

// ---------------------------------------------------------------------------
// The points spreader
// ---------------------------------------------------------------------------

/** The points still to place: the tier's points minus those placed so far. */
export const pointsLeft = (tier: AmuletTier, spread: AmuletPoints): number => {
  return amuletPoints(tier) - pointsSpent(spread)
}

/** The spread with one more point in `stat`, or the same spread if every point is placed already. */
export const addPoint = (tier: AmuletTier, spread: AmuletPoints, stat: StatName): AmuletPoints => {
  if (pointsLeft(tier, spread) <= 0) return spread
  return { ...spread, [stat]: (spread[stat] ?? 0) + 1 }
}

/** The spread with one point taken out of `stat` (a stat left at 0 is dropped), or the same spread if it has none. */
export const removePoint = (spread: AmuletPoints, stat: StatName): AmuletPoints => {
  if ((spread[stat] ?? 0) <= 0) return spread
  return withoutEmptyStats({ ...spread, [stat]: (spread[stat] ?? 0) - 1 })
}
