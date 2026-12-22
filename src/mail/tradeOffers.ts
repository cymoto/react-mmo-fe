/**
 * Trade offers: another kingdom offers some of one resource for some of
 * another, like "Valdor offers 200 arrows for 15 bronze". The player can
 * accept (if they have what's asked for) or deny.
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
import type { AcceptTradeAction, DenyTradeAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import type { SeededDice } from '../core/random'
import { RESOURCE_KINDS, RESOURCE_LABELS, type ResourceKind } from '../map/resources'
import { findLetter, withoutLetter } from './inbox'
import { rollKingdomName } from './kingdomNames'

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
export function offerValue(goods: Goods): number {
  return goods.amount * RESOURCE_VALUES[goods.resource]
}

/** A new, fair trade offer sent at `sentAt`. */
export function rollTradeOffer(dice: SeededDice, id: string, sentAt: number): TradeOffer {
  const from = rollKingdomName(dice)
  const { wantKind, giveKind } = pickTwoKinds(dice)
  const wants = rollWants(dice, wantKind)
  const gives = sizeGives(dice, giveKind, offerValue(wants))
  return { kind: 'trade', id, from, gives, wants, sentAt, expiresAt: sentAt + TRADE_OFFER_LIFETIME_MS, read: false }
}

/** Two different resources: one they want, one they give. (Never copper for copper.) */
function pickTwoKinds(dice: SeededDice): { wantKind: ResourceKind; giveKind: ResourceKind } {
  const wantKind = dice.pickFrom(RESOURCE_KINDS)
  const giveKind = dice.pickFrom(RESOURCE_KINDS.filter((kind) => kind !== wantKind))
  return { wantKind, giveKind }
}

/** How much they want: worth a random amount between the smallest and biggest trade. */
function rollWants(dice: SeededDice, kind: ResourceKind): Goods {
  const unit = RESOURCE_VALUES[kind]
  const target = dice.rollBetween(TRADE_VALUE_MIN, TRADE_VALUE_MAX)
  // Whole items only, and still inside the limits after rounding.
  const amount = clamp(Math.round(target / unit), Math.ceil(TRADE_VALUE_MIN / unit), Math.floor(TRADE_VALUE_MAX / unit))
  return { resource: kind, amount }
}

/** How much they give: worth a random share (0.8 to 1.3) of what they want, in whole items. */
function sizeGives(dice: SeededDice, kind: ResourceKind, wantedValue: number): Goods {
  const unit = RESOURCE_VALUES[kind]
  const fairness = TRADE_FAIRNESS_MIN + dice.next() * (TRADE_FAIRNESS_MAX - TRADE_FAIRNESS_MIN)
  // Rounding to whole items could push it just outside the fair range, so keep it inside.
  const fewest = Math.ceil((wantedValue * TRADE_FAIRNESS_MIN) / unit)
  const most = Math.floor((wantedValue * TRADE_FAIRNESS_MAX) / unit)
  return { resource: kind, amount: clamp(Math.round((wantedValue * fairness) / unit), fewest, most) }
}

/** The number, kept between low and high. */
function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high)
}

/** How much of a resource the player has: copper is state.copper, the rest are the kingdom's supplies. */
function amountHeld(state: GameState, kind: ResourceKind): number {
  return kind === 'copper' ? state.copper : state.map.supplies[kind]
}

/** The state with `change` added to one resource (a negative change takes some away). */
function changeHeld(state: GameState, kind: ResourceKind, change: number): GameState {
  if (kind === 'copper') return { ...state, copper: state.copper + change }
  const supplies = { ...state.map.supplies, [kind]: state.map.supplies[kind] + change }
  return { ...state, map: { ...state.map, supplies } }
}

/** Why the player can't accept this offer right now (like "Not enough copper"), or null if they can. */
export function cantAcceptReason(state: GameState, offer: TradeOffer): string | null {
  const { resource, amount } = offer.wants
  return amountHeld(state, resource) >= amount ? null : `Not enough ${RESOURCE_LABELS[resource].toLowerCase()}`
}

/** Accept a trade: pay what they want, get what they give, and the letter leaves the inbox. Refused if you're short. */
export function acceptTrade(state: GameState, action: AcceptTradeAction): GameState {
  const offer = findLetter(state.mail, action.letter)
  if (!offer || cantAcceptReason(state, offer) !== null) return state
  const paid = changeHeld(state, offer.wants.resource, -offer.wants.amount)
  const traded = changeHeld(paid, offer.gives.resource, offer.gives.amount)
  return { ...traded, mail: withoutLetter(traded.mail, offer.id) }
}

/** Deny a trade: the letter leaves the inbox and nothing else changes. */
export function denyTrade(state: GameState, action: DenyTradeAction): GameState {
  return { ...state, mail: withoutLetter(state.mail, action.letter) }
}
