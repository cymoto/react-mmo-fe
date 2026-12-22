/**
 * The quest board: a few quests to pick from.
 *
 * Each quest has a name (like "the stolen bell of Ashmoor"), a villain, a
 * number of stops, a reward, and its own seed. The seed decides every roll
 * on that quest, so the same quest always plays out the same way for the
 * same choices. When you start a quest, it leaves the board, and a new one
 * takes its place on the next tick.
 */
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { fillBlanks } from './story/fillBlanks'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'
import { QUEST_BOARD_SIZE, QUEST_STOPS_MIN, QUEST_STOPS_MAX, COPPER_PER_STOP, EXPERIENCE_PER_STOP } from '../config/quests'

// These numbers live in the config files (src/config/), so they're easy to change.
export { QUEST_BOARD_SIZE, QUEST_STOPS_MIN, QUEST_STOPS_MAX, COPPER_PER_STOP, EXPERIENCE_PER_STOP }

export interface QuestReward {
  /** Copper paid when the party comes home. */
  copper: number
  /** Experience each party member gets. */
  experience: number
}

export interface QuestOffer {
  /** A short unique id like "q3". */
  id: string
  /** Like "the stolen bell of Ashmoor". */
  name: string
  villain: string
  /** The town in the name. Events can mention it as {place}. */
  place: string
  stops: number
  /** Starts the quest's own seeded dice. */
  seed: number
  reward: QuestReward
}

/** The reward for a quest with this many stops. */
export function questReward(stops: number): QuestReward {
  return { copper: stops * COPPER_PER_STOP, experience: stops * EXPERIENCE_PER_STOP }
}

/** Adds new quests until the board is full. A full board gives back the same state. */
export function fillQuestBoard(state: GameState, library: StoryLibrary = STORY): GameState {
  const missing = QUEST_BOARD_SIZE - state.questOffers.length
  if (missing <= 0) return state
  const dice = new SeededDice(state.seed)
  const newOffers: QuestOffer[] = []
  for (let i = 0; i < missing; i++) {
    newOffers.push(rollQuestOffer(dice, `q${state.nextQuestNumber + i}`, library))
  }
  return {
    ...state,
    questOffers: [...state.questOffers, ...newOffers],
    nextQuestNumber: state.nextQuestNumber + missing,
    seed: dice.seed,
  }
}

/** Rolls one new quest: villain, place, name, number of stops, and a seed of its own. */
export function rollQuestOffer(dice: SeededDice, id: string, library: StoryLibrary): QuestOffer {
  const villain = dice.pickFrom(library.villains)
  const place = dice.pickFrom(library.places)
  const name = fillBlanks(dice.pickFrom(library.questNames), { place })
  const stops = dice.rollBetween(QUEST_STOPS_MIN, QUEST_STOPS_MAX)
  // A whole number from 0 to 4,294,967,295, like every seed.
  const seed = Math.floor(dice.next() * 4_294_967_296)
  return { id, name, villain, place, stops, seed, reward: questReward(stops) }
}
