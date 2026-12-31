
/**
 * The Expeditions board (n): one card for each of the seven resources, each with its haul, its
 * stops and its risk. There's no timer and starting one is free; taking a card rolls a new one
 * for that resource in its place.
 *
 * The board is rolled from the game's seed (mixed with how many cards have been rolled), so it
 * never moves the game's dice on. A game saved before expeditions has no board saved: it reads
 * the first board from its seed, the same every time, until a trip is taken (then it's saved).
 */
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { RESOURCE_KINDS, type ResourceKind } from '../../map/resources'
import { EXPEDITION_RISKS } from '../kinds/expeditionKind'
import { EXPEDITION_KIND } from '../kinds/questKinds'
import { rollSeed } from '../rollSeed'
import type { ExpeditionBoard, ExpeditionCard, ExpeditionOffer } from './expeditionTypes'

/** The cards on the board, one for each resource in the resources' order, for the Expeditions tab. */
export const expeditionsOnOffer = (state: GameState): ExpeditionCard[] => {
  return expeditionBoardOf(state).offers.map(cardOf)
}

/** The board as saved, or (in a game that hasn't saved one yet) the first board, rolled from the game's seed. */
export const expeditionBoardOf = (state: GameState): ExpeditionBoard => {
  return state.expeditionBoard ?? firstBoard(state.seed)
}

/** The card waiting for this resource, or undefined. */
export const offerFor = (state: GameState, resource: ResourceKind): ExpeditionOffer | undefined => {
  return expeditionBoardOf(state).offers.find((offer) => offer.resource === resource)
}

/** The state with this resource's card taken and a fresh one rolled in its place (the others stay as they are). */
export const withOfferTaken = (state: GameState, resource: ResourceKind): GameState => {
  const board = expeditionBoardOf(state)
  const rolled = board.rolled + 1
  const fresh = rollExpeditionOffer(resource, new SeededDice(offerSeed(state.seed, rolled)))
  const offers = board.offers.map((offer) => (offer.resource === resource ? fresh : offer))
  return { ...state, expeditionBoard: { offers, rolled } }
}

/** How much a trip brings home before any bonus: the resource's haul per stop × the stops × the risk's haul times, rounded. */
export const expeditionHaul = (offer: ExpeditionOffer): number => {
  const perStop = EXPEDITION_KIND.resources[offer.resource].haulPerStop
  return Math.round(perStop * offer.stops * EXPEDITION_KIND.risks[offer.risk].haulTimes)
}

/** One offer for this resource: its risk, its stops and its own seed, rolled in that order. */
const rollExpeditionOffer = (resource: ResourceKind, dice: SeededDice): ExpeditionOffer => {
  const risk = dice.pickFrom(EXPEDITION_RISKS)
  const stops = dice.rollBetween(EXPEDITION_KIND.stops.min, EXPEDITION_KIND.stops.max)
  return { resource, risk, stops, seed: rollSeed(dice) }
}

/** A saved offer as the screen shows it, with its haul and title worked out. */
const cardOf = (offer: ExpeditionOffer): ExpeditionCard => {
  return { resource: offer.resource, risk: offer.risk, haul: expeditionHaul(offer), stops: offer.stops, title: EXPEDITION_KIND.resources[offer.resource].title }
}

/** The first board: one offer for each resource, numbered 1 to 7. */
const firstBoard = (seed: number): ExpeditionBoard => {
  const offers = RESOURCE_KINDS.map((resource, index) => rollExpeditionOffer(resource, new SeededDice(offerSeed(seed, index + 1))))
  return { offers, rolled: offers.length }
}

/**
 * Mixed into the game's seed for each offer's own dice. Any fixed number works, but it must
 * never change, or the same game would roll other expeditions.
 */
const EXPEDITION_SEED_MIX = 0xe4b

/** Offer number `rolled`'s own seed, from the game's seed (which isn't moved on). */
const offerSeed = (seed: number, rolled: number): number => {
  // Math.imul multiplies like 32-bit integers do, so each number lands far from the last; ">>> 0" keeps it a whole number from 0 up.
  return (seed ^ EXPEDITION_SEED_MIX ^ Math.imul(rolled, 0x9e3779b1)) >>> 0
}
