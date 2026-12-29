/**
 * Trade offers: another kingdom offers some of one resource for some of
 * another, like "Valdor offers 200 arrows for 15 bronze". The player can
 * accept (if they have what's asked for) or deny: that part is in trading.ts.
 * This file says what an offer is and how a new one is rolled.
 *
 * Offers are rolled with the seeded dice, but kept fair:
 * 1. Pick what they want and what they give: two different resources.
 * 2. Pick how much they want, worth between TRADE_VALUE_MIN and TRADE_VALUE_MAX copper.
 * 3. Size what they give so it's worth 0.8 to 1.3 times what they want
 *    (TRADE_FAIRNESS_MIN to TRADE_FAIRNESS_MAX), using RESOURCE_VALUES.
 * All the numbers are in src/config/mail.ts.
 */
import {
  RESOURCE_VALUES,
  TRADE_FAIRNESS_MAX,
  TRADE_FAIRNESS_MIN,
  TRADE_OFFER_LIFETIME_MS,
  TRADE_VALUE_MAX,
  TRADE_VALUE_MIN,
} from '../config/mail'
import type { SeededDice } from '../core/random'
import { RESOURCE_KINDS, type ResourceKind } from '../map/resources'
import { rollKingdomName } from './kingdomNames'

// Accepting and denying used to live in this file, and other code still
// imports them from here, so they're passed on from trading.ts.
export { acceptTrade, cantAcceptReason, denyTrade } from './trading'

/** An amount of one resource, like 200 arrows. */
export interface Goods {
  resource: ResourceKind
  amount: number
}

export interface TradeOffer {
  kind: 'trade'
  /** A short unique id like "m3". */
  id: string
  /** The kingdom that sent it, like "Valdor". */
  from: string
  /** What they give you if you accept. */
  gives: Goods
  /** What they want from you in return. */
  wants: Goods
  /** When it was sent, and when it's taken back (milliseconds since 1970). */
  sentAt: number
  expiresAt: number
  /** Whether the player has opened the inbox since it came. */
  read: boolean
}

/** What some goods are worth, in copper. */
export const offerValue = (goods: Goods): number => {
  return goods.amount * RESOURCE_VALUES[goods.resource]
}

/**
 * A new, fair trade offer sent at `sentAt`.
 * The dice are rolled in this order: the kingdom's name, the two resources,
 * how much they want, then how fair the offer is.
 */
export const rollTradeOffer = (dice: SeededDice, id: string, sentAt: number): TradeOffer => {
  const from = rollKingdomName(dice)
  const { wantKind, giveKind } = pickTwoKinds(dice)
  const wants = rollWants(dice, wantKind)
  const gives = sizeGives(dice, giveKind, offerValue(wants))
  return { kind: 'trade', id, from, gives, wants, sentAt, expiresAt: sentAt + TRADE_OFFER_LIFETIME_MS, read: false }
}

/** Two different resources: one they want, one they give. (Never copper for copper.) */
const pickTwoKinds = (dice: SeededDice): { wantKind: ResourceKind; giveKind: ResourceKind } => {
  const wantKind = dice.pickFrom(RESOURCE_KINDS)
  const giveKind = dice.pickFrom(RESOURCE_KINDS.filter((kind) => kind !== wantKind))
  return { wantKind, giveKind }
}

/** How much they want: worth a random amount between the smallest and biggest trade. */
const rollWants = (dice: SeededDice, kind: ResourceKind): Goods => {
  const unitValue = RESOURCE_VALUES[kind]
  const targetValue = dice.rollBetween(TRADE_VALUE_MIN, TRADE_VALUE_MAX)
  // Whole items only, and still inside the limits after rounding.
  const fewest = Math.ceil(TRADE_VALUE_MIN / unitValue)
  const most = Math.floor(TRADE_VALUE_MAX / unitValue)
  return { resource: kind, amount: clamp(Math.round(targetValue / unitValue), fewest, most) }
}

/** How much they give: worth a random share (0.8 to 1.3) of what they want, in whole items. */
const sizeGives = (dice: SeededDice, kind: ResourceKind, wantedValue: number): Goods => {
  const unitValue = RESOURCE_VALUES[kind]
  // A random number between the fairness limits, like 1.07 (they give 7% more than they take).
  const fairness = TRADE_FAIRNESS_MIN + dice.next() * (TRADE_FAIRNESS_MAX - TRADE_FAIRNESS_MIN)
  // Rounding to whole items could push it just outside the fair range, so keep it inside.
  const fewest = Math.ceil((wantedValue * TRADE_FAIRNESS_MIN) / unitValue)
  const most = Math.floor((wantedValue * TRADE_FAIRNESS_MAX) / unitValue)
  return { resource: kind, amount: clamp(Math.round((wantedValue * fairness) / unitValue), fewest, most) }
}

/** The number, kept between low and high. */
const clamp = (value: number, low: number, high: number): number => {
  return Math.min(Math.max(value, low), high)
}
