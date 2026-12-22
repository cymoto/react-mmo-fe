/**
 * The quest board: a few quests to pick from.
 *
 * Each quest has a name (like "the stolen bell of Ashmoor"), a villain, a
 * number of stops, a reward, and its own seed. The seed decides every roll
 * on that quest, so the same quest always plays out the same way for the
 * same choices. When you start a quest, it leaves the board, and a new one
 * takes its place on the next tick. While bandits camp on a road, the board
 * also has a quest to clear them (see map/banditCamps.ts).
 */
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { fillBlanks } from './story/fillBlanks'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'
import { QUEST_BOARD_SIZE, QUEST_STOPS_MIN, QUEST_STOPS_MAX, COPPER_PER_STOP, EXPERIENCE_PER_STOP, CAMP_QUEST_REWARD_BONUS } from '../config/quests'
import { campQuestName } from '../map/banditCamps'
import type { Village } from '../map/villages'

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
  /** For a quest to clear a bandit camp, the id of the village whose road it's on; null for any other quest. */
  clearsCamp: string | null
}

/** The reward for a quest with this many stops. */
export function questReward(stops: number): QuestReward {
  return { copper: stops * COPPER_PER_STOP, experience: stops * EXPERIENCE_PER_STOP }
}

/**
 * Adds new quests until the board has its usual number, plus one quest for each
 * bandit camp that doesn't have one yet. A full board gives back the same state.
 */
export function fillQuestBoard(state: GameState, library: StoryLibrary = STORY): GameState {
  const usual = state.questOffers.filter((offer) => offer.clearsCamp === null).length
  // A camp already has a quest if one on the board, or the quest under way, clears it.
  const hasQuest = (id: string) => state.questOffers.some((offer) => offer.clearsCamp === id) || state.activeQuest?.clearsCamp === id
  const campsWithout = state.map.villages.filter((village) => village.banditCamp && !hasQuest(village.id))
  const missing = Math.max(0, QUEST_BOARD_SIZE - usual)
  if (missing === 0 && campsWithout.length === 0) return state
  const dice = new SeededDice(state.seed)
  const newOffers: QuestOffer[] = []
  const nextId = () => `q${state.nextQuestNumber + newOffers.length}`
  for (let i = 0; i < missing; i++) newOffers.push(rollQuestOffer(dice, nextId(), library))
  for (const village of campsWithout) newOffers.push(campQuest(rollQuestOffer(dice, nextId(), library), village))
  return {
    ...state,
    questOffers: [...state.questOffers, ...newOffers],
    nextQuestNumber: state.nextQuestNumber + newOffers.length,
    seed: dice.seed,
  }
}

/** A rolled quest turned into one that clears the bandit camp on this village's road, with a bigger reward. */
function campQuest(offer: QuestOffer, village: Village): QuestOffer {
  const reward = { copper: Math.round(offer.reward.copper * CAMP_QUEST_REWARD_BONUS), experience: Math.round(offer.reward.experience * CAMP_QUEST_REWARD_BONUS) }
  return { ...offer, name: campQuestName(village), reward, clearsCamp: village.id }
}

/** Rolls one new quest: villain, place, name, number of stops, and a seed of its own. */
export function rollQuestOffer(dice: SeededDice, id: string, library: StoryLibrary): QuestOffer {
  const villain = dice.pickFrom(library.villains)
  const place = dice.pickFrom(library.places)
  const name = fillBlanks(dice.pickFrom(library.questNames), { place })
  const stops = dice.rollBetween(QUEST_STOPS_MIN, QUEST_STOPS_MAX)
  // A whole number from 0 to 4,294,967,295, like every seed.
  const seed = Math.floor(dice.next() * 4_294_967_296)
  return { id, name, villain, place, stops, seed, reward: questReward(stops), clearsCamp: null }
}
