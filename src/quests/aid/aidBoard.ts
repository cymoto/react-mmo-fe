/**
 * The aid quest on the quest board (n): one at a time, and a new one every
 * AID_QUEST_EVERY_HOURS that takes the place of the one waiting.
 *
 * Each needs some food and some medicine (each from AID_CARGO_MIN to AID_CARGO_MAX).
 * Every AID_CARGO_STEP more of the two together is one "step", which raises the reward
 * and the enemies (the challenge rating, the raiders at the convoy battles, the pirates at sea).
 *
 * The aid quest rolls with its own dice (the game's seed mixed with how many have been
 * rolled), so it never moves the game's dice on: the inn, the usual quests and the map roll
 * just as they did before aid quests came along.
 */
import {
  AID_BASE_CHALLENGE_RATING,
  AID_BASE_CONVOY_STRENGTH,
  AID_BASE_PIRATE_RATING,
  AID_BASE_REWARD_COPPER,
  AID_CARGO_MAX,
  AID_CARGO_MIN,
  AID_CARGO_ROUNDING,
  AID_CARGO_STEP,
  AID_CHALLENGE_RATING_PER_STEP,
  AID_CONVOY_STRENGTH_PER_STEP,
  AID_EXPERIENCE_PER_STOP,
  AID_PIRATE_RATING_PER_STEP,
  AID_QUEST_EVERY_HOURS,
  AID_QUEST_NAME,
  AID_REWARD_PER_STEP_COPPER,
  AID_ROUTES,
  AID_STOP_PLANS,
  type AidRoute,
} from '../../config/aidQuests'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { rollKingdomName } from '../../mail/kingdomNames'
import { isPortOpen } from '../../map/townUnlocks'
import { hours } from '../../port/port'
import type { QuestOffer, QuestReward } from '../questBoard'
import { rollSeed } from '../rollSeed'
import { cargoTotal, type AidCargo } from './aidQuest'
import { fillBlanks } from '../story/fillBlanks'

/** When the next aid quest rolls, and how many have rolled so far (for their ids and seeds). Saved in the game state. */
export interface AidBoard {
  nextRollAt: number
  rolled: number
}

/** How many steps of AID_CARGO_STEP the cargo is above the smallest aid quest (0 or more). */
export const aidSteps = (cargo: AidCargo): number => {
  return Math.max(0, Math.floor((cargoTotal(cargo) - smallestCargoTotal()) / AID_CARGO_STEP))
}

/** The food and medicine together of the smallest aid quest: AID_CARGO_MIN of each. */
const smallestCargoTotal = (): number => {
  return cargoTotal({ food: AID_CARGO_MIN, medicine: AID_CARGO_MIN })
}

/** What an aid quest pays: the base reward plus each step's, and experience for each stop. */
export const aidReward = (cargo: AidCargo, stops: number): QuestReward => {
  return { copper: AID_BASE_REWARD_COPPER + aidSteps(cargo) * AID_REWARD_PER_STEP_COPPER, experience: stops * AID_EXPERIENCE_PER_STOP }
}

/** The enemies' challenge rating (a whole number, 1 or more): it rises by AID_CHALLENGE_RATING_PER_STEP a step, rounded down. */
export const aidChallengeRating = (cargo: AidCargo): number => {
  return AID_BASE_CHALLENGE_RATING + Math.floor(aidSteps(cargo) * AID_CHALLENGE_RATING_PER_STEP)
}

/** How strong the raiders at each convoy battle are. */
const convoyStrength = (cargo: AidCargo): number => {
  return AID_BASE_CONVOY_STRENGTH + aidSteps(cargo) * AID_CONVOY_STRENGTH_PER_STEP
}

/** How many points of pirate ships come at each sea fight. */
const pirateRating = (cargo: AidCargo): number => {
  return AID_BASE_PIRATE_RATING + aidSteps(cargo) * AID_PIRATE_RATING_PER_STEP
}

/**
 * Rolls one aid quest: the kingdom in need, the route (only 'ground' while the port town
 * is shut), the food, the medicine and its own seed, rolled in that order.
 */
export const rollAidOffer = (dice: SeededDice, id: string, portOpen: boolean): QuestOffer => {
  const kingdom = rollKingdomName(dice)
  const route: AidRoute = portOpen ? dice.pickFrom(AID_ROUTES) : 'ground'
  const cargo = { food: rollAmount(dice), medicine: rollAmount(dice) }
  const stops = AID_STOP_PLANS[route].length
  return {
    id,
    // The name from aidQuests.json, like "{kingdom} needs aid", with the kingdom filled in.
    name: fillBlanks(AID_QUEST_NAME, { kingdom }),
    // No villain: an aid quest has no boss (n). The kingdom's name fills {place} in the events.
    villain: '',
    place: kingdom,
    stops,
    seed: rollSeed(dice),
    reward: aidReward(cargo, stops),
    clearsCamp: null,
    challengeRating: aidChallengeRating(cargo),
    aid: { kingdom, route, cargo, convoyStrength: convoyStrength(cargo), pirateRating: pirateRating(cargo) },
  }
}

/** An amount of food or medicine: AID_CARGO_MIN to AID_CARGO_MAX, in whole AID_CARGO_ROUNDING (tens). */
const rollAmount = (dice: SeededDice): number => {
  return dice.rollBetween(AID_CARGO_MIN / AID_CARGO_ROUNDING, AID_CARGO_MAX / AID_CARGO_ROUNDING) * AID_CARGO_ROUNDING
}

/** The aid quest waiting on the board, or undefined. */
export const aidOfferOnBoard = (state: GameState): QuestOffer | undefined => {
  return state.questOffers.find((offer) => offer.aid !== undefined)
}

/**
 * When a new aid quest is due (always, in a game that has never had one), the one waiting
 * on the board (if any) goes and a new one takes its place; the next is due AID_QUEST_EVERY_HOURS later.
 * Otherwise the very same state comes back.
 */
export const refreshAidQuestIfDue = (state: GameState, now: number): GameState => {
  const board = state.aidBoard ?? { nextRollAt: now, rolled: 0 }
  if (now < board.nextRollAt) return state
  const rolled = board.rolled + 1
  const offer = rollAidOffer(new SeededDice(aidSeed(state.seed, rolled)), `aid${rolled}`, isPortOpen(state.map))
  return {
    ...state,
    questOffers: [...state.questOffers.filter((other) => !other.aid), offer],
    aidBoard: { nextRollAt: now + hours(AID_QUEST_EVERY_HOURS), rolled },
  }
}

/**
 * Mixed into the game's seed for each aid quest's own dice. Any fixed number works, but it
 * must never change, or the same game would roll other aid quests.
 */
const AID_SEED_MIX = 0xa1d

/** The aid quest number `rolled`'s own seed, from the game's seed (which isn't moved on). */
const aidSeed = (seed: number, rolled: number): number => {
  // Math.imul multiplies like 32-bit integers do, so each number lands far from the last; ">>> 0" keeps it a whole number from 0 up.
  return (seed ^ AID_SEED_MIX ^ Math.imul(rolled, 0x9e3779b1)) >>> 0
}
