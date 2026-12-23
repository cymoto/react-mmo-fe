/**
 * Trading: what happens when the player accepts or denies a trade offer
 * (see tradeOffers.ts for what an offer is and how one is rolled).
 *
 * Accepting pays what the other kingdom wants and gets what it gives.
 * Copper is the player's own copper (state.copper); every other resource
 * comes from, or goes to, the kingdom's supplies (state.map.supplies).
 */
import type { AcceptTradeAction, DenyTradeAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { RESOURCE_LABELS, type ResourceKind } from '../map/resources'
import { findTradeOffer, withoutLetter } from './inbox'
import type { Goods, TradeOffer } from './tradeOffers'

/** Why the player can't accept this offer right now (like "Not enough copper"), or null if they can. */
export function cantAcceptReason(state: GameState, offer: TradeOffer): string | null {
  return hasEnough(state, offer.wants) ? null : `Not enough ${RESOURCE_LABELS[offer.wants.resource].toLowerCase()}`
}

/** Accept a trade: pay what they want, get what they give, and the letter leaves the inbox. Refused if you're short. */
export function acceptTrade(state: GameState, action: AcceptTradeAction): GameState {
  const offer = findTradeOffer(state.mail, action.letter)
  if (!offer || cantAcceptReason(state, offer) !== null) return state
  const paid = changeHeld(state, offer.wants.resource, -offer.wants.amount)
  const traded = changeHeld(paid, offer.gives.resource, offer.gives.amount)
  return { ...traded, mail: withoutLetter(traded.mail, offer.id) }
}

/** Deny a trade: the letter leaves the inbox and nothing else changes. (Only a trade offer can be denied; a fight letter stays until its fight is over.) */
export function denyTrade(state: GameState, action: DenyTradeAction): GameState {
  if (!findTradeOffer(state.mail, action.letter)) return state
  return { ...state, mail: withoutLetter(state.mail, action.letter) }
}

/** True when the player holds at least this many of these goods. */
function hasEnough(state: GameState, goods: Goods): boolean {
  return amountHeld(state, goods.resource) >= goods.amount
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
