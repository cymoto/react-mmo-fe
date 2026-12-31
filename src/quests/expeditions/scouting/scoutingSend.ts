/**
 * Sending a scouting party (n): from an expedition's card, the player picks 1 to 8 heroes (never
 * their own character) and how much of each supply to send. The card leaves the board and a new
 * one is rolled for its resource, just like taking it yourself (see withOfferTaken in ../expeditionBoard.ts).
 *
 * It doesn't take the quest slot: a party can go while you're on a quest or an expedition, and up
 * to SCOUTING_PARTIES_AT_ONCE can be out together. The heroes can't be on that quest, captain a
 * ship, or be out with another party (or worn out from a failed one).
 *
 * The party is away SCOUTING_MS_PER_STOP for each stop, counted from the last tick (the game's
 * clock), and comes home on a later tick (see scoutingReturn.ts).
 */
import { SCOUTING_MS_PER_STOP, SCOUTING_PARTIES_AT_ONCE, SCOUTING_PARTY_MAX, SCOUTING_PARTY_MIN } from '../../../config/scoutingParties'
import type { SendScoutingPartyAction } from '../../../core/actions'
import type { GameState } from '../../../core/gameState'
import { findAdventurer } from '../../../heroes/adventurers'
import type { ResourceKind, SupplyKind } from '../../../map/resources'
import { captainQuestBlock, isAtSea } from '../../../port/captains'
import { isOnQuest } from '../../activeQuest'
import { expeditionBoardOf, expeditionHaul, offerFor, withOfferTaken } from '../expeditionBoard'
import type { ExpeditionOffer } from '../expeditionTypes'
import { scoutingBusyReason, scoutingPartiesAway, scoutingPartiesOf } from './scoutingBusy'
import { scoutingChance } from './scoutingChance'
import { enoughSupplies, usableSupplyKinds } from './scoutingSupplies'
import type { ResourceAmounts, ScoutingParty } from './scoutingTypes'

/** Whether a party can be sent, and if not, why (the screen shows the reason under the Send button). */
export type CanSend = { ok: true } | { ok: false; reason: string }

/** Whether these heroes can be sent on this resource's card now, or the first reason they can't. */
export const canSendScoutingParty = (state: GameState, resource: ResourceKind, party: readonly string[]): CanSend => {
  const reason = boardBlock(state, resource) ?? sizeBlock(party) ?? party.map((id) => heroBlock(state, id)).find((block) => block !== null) ?? null
  return reason === null ? { ok: true } : { ok: false, reason }
}

/**
 * The rule for the sendScoutingParty action: the party sets off with the supplies it can use (whole
 * amounts, no more than the store has; the rest stay), and the card is taken off the board.
 * Nothing changes if the party can't be sent (see canSendScoutingParty).
 */
export const sendScoutingParty = (state: GameState, action: SendScoutingPartyAction): GameState => {
  const offer = offerFor(state, action.resource)
  if (!offer || !canSendScoutingParty(state, action.resource, action.party).ok) return state
  const supplies = suppliesToTake(state, action.party, action.supplies)
  const party = newParty(state, offer, [...action.party], supplies)
  const taken = withOfferTaken(withoutSupplies(state, supplies), offer.resource)
  return { ...taken, scoutingParties: [...scoutingPartiesOf(state), party] }
}

/** Why the board stops a party: no card for the resource, or too many parties out already. Null when it doesn't. */
const boardBlock = (state: GameState, resource: ResourceKind): string | null => {
  if (!offerFor(state, resource)) return 'No expedition for that resource'
  if (scoutingPartiesAway(state).length >= SCOUTING_PARTIES_AT_ONCE) return `${SCOUTING_PARTIES_AT_ONCE} scouting parties are already out`
  return null
}

/** Why the party's size stops it: too few, too many, or someone in it twice. Null when it's fine. */
const sizeBlock = (party: readonly string[]): string | null => {
  if (party.length < SCOUTING_PARTY_MIN) return 'Pick at least one hero'
  if (party.length > SCOUTING_PARTY_MAX) return `At most ${SCOUTING_PARTY_MAX} heroes can go`
  // A Set keeps one of each id, so it's smaller than the list when someone is in it twice.
  if (new Set(party).size !== party.length) return 'Someone is picked twice'
  return null
}

/** Why this hero can't go: not hired, your own character, on the quest, a captain, at sea, or busy scouting. Null when they can. */
const heroBlock = (state: GameState, heroId: string): string | null => {
  if (!findAdventurer(state.adventurers, heroId)) return 'Not one of your heroes'
  if (heroId === state.playerHeroId) return 'You can’t go with a scouting party'
  if (isOnQuest(state, heroId)) return 'Away on a quest'
  if (isAtSea(state, heroId)) return 'At sea, captaining a ship'
  const busy = scoutingBusyReason(state, heroId)
  if (busy === 'Scouting') return 'Away scouting'
  if (busy === 'Worn out') return 'Worn out from scouting'
  return captainQuestBlock(state, heroId)
}

/** What the party really takes: each kind it can use, a whole amount from 0 up, at most what the store has. */
const suppliesToTake = (state: GameState, party: readonly string[], asked: ResourceAmounts): ResourceAmounts => {
  const taken: ResourceAmounts = {}
  for (const kind of usableSupplyKinds(state, party)) {
    const amount = Math.min(wholeAtLeastZero(asked[kind]), state.map.supplies[kind])
    if (amount > 0) taken[kind] = amount
  }
  return taken
}

/** A sent amount as a whole number from 0 up (anything that isn't a real number counts as 0). */
const wholeAtLeastZero = (amount: unknown): number => {
  return typeof amount === 'number' && Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0
}

/** The store with the party's supplies taken out. */
const withoutSupplies = (state: GameState, supplies: ResourceAmounts): GameState => {
  const left = { ...state.map.supplies }
  for (const [kind, amount] of Object.entries(supplies)) left[kind as SupplyKind] -= amount ?? 0
  return { ...state, map: { ...state.map, supplies: left } }
}

/** The new party: the card's numbers, its chance with these supplies, and when it gets back. */
const newParty = (state: GameState, offer: ExpeditionOffer, party: string[], supplies: ResourceAmounts): ScoutingParty => {
  const startedAt = state.lastTickAt
  return {
    // The board counts every card it rolls, and taking this one rolls the next, so the count after it is new every time.
    id: `scout${expeditionBoardOf(state).rolled + 1}`,
    resource: offer.resource,
    risk: offer.risk,
    stops: offer.stops,
    haul: expeditionHaul(offer),
    party,
    supplies,
    enough: enoughSupplies(state, offer.resource, party),
    chance: scoutingChance(state, { resource: offer.resource, party }, supplies),
    seed: offer.seed,
    startedAt,
    returnsAt: startedAt + offer.stops * SCOUTING_MS_PER_STOP,
  }
}
