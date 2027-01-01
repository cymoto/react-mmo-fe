/**
 * Starting an expedition (n): the player picks a card on the Expeditions board and a party.
 *
 * It shares the quest slot: it can't start while a quest (or another trip) is under way, and no quest
 * can start during it. The party is picked as for a quest (see isValidParty in ../questStart.ts): up to
 * MAX_PARTY heroes, unique heroes too, but no ship's captain. Your own character is picked like any
 * other hero (n: "just click ur character to take em"): they go only when picked, and then their fall
 * fails the trip; with them home, the trip fails only when every hero sent falls. At least one hero
 * must go. It's free and there's no timer (only a scouting party is away for a while). The party takes all the kingdom's
 * supplies and brings back what's left. The card leaves the board and a new one is rolled for its resource.
 */
import type { StartExpeditionAction } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import type { QuestBetweenStops } from '../activeQuest'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import type { QuestOffer } from '../questBoard'
import { isValidParty, questAtTheGate } from '../questStart'
import { takeSuppliesForQuest } from '../questSupplies'
import { STORY } from '../story/library'
import type { StoryLibrary } from '../story/types'
import { expeditionBoardOf, expeditionHaul, offerFor, withOfferTaken } from './expeditionBoard'
import { setUpExpeditionStop } from './expeditionStops'
import type { ExpeditionOffer, ExpeditionRun } from './expeditionTypes'

/**
 * Starts the trip on this resource's card with the picked heroes (your own character only if picked), and sets up its first stop.
 * Nothing changes if a quest or trip is under way, there's no card for the resource, nobody is picked, or the party isn't valid.
 */
export const startExpedition = (state: GameState, action: StartExpeditionAction, library: StoryLibrary = STORY): GameState => {
  const offer = offerFor(state, action.resource)
  if (state.activeQuest || !offer || action.party.length === 0 || !isValidParty(state, action.party)) return state

  const party = expeditionParty(state, action.party)
  const { state: kingdomWithoutSupplies, supplies } = takeSuppliesForQuest(state)
  const atTheGate = tripAtTheGate(state, offer, party, supplies, library)
  return {
    ...withOfferTaken(kingdomWithoutSupplies, offer.resource),
    activeQuest: setUpExpeditionStop(atTheGate, state, library),
    // A new trip hides the last quest's (or trip's) result message.
    questResult: null,
  }
}

/**
 * Who goes on the trip: the picked heroes, with your own character first when they're picked
 * (the first party tile in a fight is theirs, as on a quest). Nobody else is added.
 */
export const expeditionParty = (state: GameState, picked: readonly string[]): string[] => {
  const you = state.playerHeroId
  if (you === null || !picked.includes(you)) return [...picked]
  return [you, ...picked.filter((id) => id !== you)]
}

/** The trip before its first stop: the party at full HP with the supplies, and its run with nothing found yet. */
const tripAtTheGate = (state: GameState, offer: ExpeditionOffer, party: readonly string[], supplies: QuestBetweenStops['supplies'], library: StoryLibrary): QuestBetweenStops => {
  const dice = new SeededDice(offer.seed)
  const asOffer = questOfferFor(offer, expeditionBoardOf(state).rolled, dice, library)
  return { ...questAtTheGate(state, asOffer, party, supplies), seed: dice.seed, expedition: freshRun(offer) }
}

/**
 * The card as a quest offer, the shape a quest starts from (see questAtTheGate). The town for the
 * events' {place} blank is rolled first with the trip's dice. No villain, no camp, no copper reward
 * (the haul is the reward): only the experience for its stops.
 */
const questOfferFor = (offer: ExpeditionOffer, rolled: number, dice: SeededDice, library: StoryLibrary): QuestOffer => {
  const place = library.places.length > 0 ? dice.pickFrom(library.places) : ''
  return {
    id: `expedition${rolled}`,
    name: EXPEDITION_KIND.resources[offer.resource].title,
    villain: '',
    place,
    stops: offer.stops,
    seed: offer.seed,
    reward: { copper: 0, experience: offer.stops * EXPEDITION_KIND.experiencePerStop },
    clearsCamp: null,
    challengeRating: EXPEDITION_KIND.risks[offer.risk].challengeRating,
  }
}

/** The trip's run at the gate: its resource, risk and haul, and nothing found yet. */
const freshRun = (offer: ExpeditionOffer): ExpeditionRun => {
  return { resource: offer.resource, risk: offer.risk, baseHaul: expeditionHaul(offer), haulPercent: 0, site: null, scouted: false, fight: null, again: false, siteChoices: [] }
}
