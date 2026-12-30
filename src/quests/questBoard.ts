/**
 * The quest board: a few quests to pick from.
 *
 * Each quest has a name (like "the stolen bell of Ashmoor"), a villain, a
 * number of stops, a reward, and its own seed. The seed decides every roll
 * on that quest, so the same quest always plays out the same way for the
 * same choices. When you start a quest, it leaves the board, and a new one
 * takes its place on the next tick. While bandits camp on a road, the board
 * also has a quest to clear them (see map/raids/banditCamps.ts), and there's
 * always one aid quest on it too (see aid/aidBoard.ts).
 */
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { fillBlanks } from './story/fillBlanks'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'
import { QUEST_BOARD_SIZE, QUEST_STOPS_MIN, QUEST_STOPS_MAX, COPPER_PER_STOP, EXPERIENCE_PER_STOP, CAMP_QUEST_REWARD_BONUS } from '../config/quests'
import { campQuestName } from '../map/raids/banditCamps'
import type { Village } from '../map/villages'
import { isVillageOpen } from '../map/townUnlocks'
import { DEFAULT_CHALLENGE_RATING } from '../config/challengeRating'
import type { AidDetails } from './aid/aidQuest'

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
  /** How tough the quest's enemies are (see battle/challengeRating.ts). Usual quests are CR 1 for now; aid quests rise with their cargo. */
  challengeRating: number
  /** For an aid quest (see aid/aidBoard.ts), the kingdom, route and cargo; left out for any other quest. */
  aid?: AidDetails
}

/** The reward for a quest with this many stops. */
export const questReward = (stops: number): QuestReward => {
  return { copper: stops * COPPER_PER_STOP, experience: stops * EXPERIENCE_PER_STOP }
}

/**
 * Adds new quests until the board has its usual number, plus one quest for each
 * bandit camp that doesn't have one yet. A full board gives back the same state.
 * New quests are rolled with the game's dice: the usual ones first, then the camp ones.
 */
export const fillQuestBoard = (state: GameState, library: StoryLibrary = STORY): GameState => {
  const missing = missingUsualQuests(state)
  const camps = campsWithoutAQuest(state)
  if (missing === 0 && camps.length === 0) return state

  const dice = new SeededDice(state.seed)
  const newOffers: QuestOffer[] = []
  // Quest ids count up from the game's next quest number: q4, q5, q6...
  const nextId = () => `q${state.nextQuestNumber + newOffers.length}`
  for (let i = 0; i < missing; i++) newOffers.push(rollQuestOffer(dice, nextId(), library))
  for (const village of camps) newOffers.push(campQuest(rollQuestOffer(dice, nextId(), library), village))
  return {
    ...state,
    questOffers: [...state.questOffers, ...newOffers],
    nextQuestNumber: state.nextQuestNumber + newOffers.length,
    seed: dice.seed,
  }
}

/** How many usual quests (not camp or aid quests) the board is short of QUEST_BOARD_SIZE. */
const missingUsualQuests = (state: GameState): number => {
  const usual = state.questOffers.filter((offer) => offer.clearsCamp === null && !offer.aid).length
  return Math.max(0, QUEST_BOARD_SIZE - usual)
}

/** The open villages (see map/townUnlocks.ts) with a bandit camp on their road that no quest clears yet. */
const campsWithoutAQuest = (state: GameState): Village[] => {
  return state.map.villages.filter((village) => village.banditCamp && isVillageOpen(state.map, village.id) && !hasCampQuest(state, village.id))
}

/** True when a quest on the board, or the quest under way, clears this village's camp. */
const hasCampQuest = (state: GameState, villageId: string): boolean => {
  return state.questOffers.some((offer) => offer.clearsCamp === villageId) || state.activeQuest?.clearsCamp === villageId
}

/** A rolled quest turned into one that clears the bandit camp on this village's road, with a bigger reward. */
export const campQuest = (offer: QuestOffer, village: Village): QuestOffer => {
  return { ...offer, name: campQuestName(village), reward: scaledReward(offer.reward, CAMP_QUEST_REWARD_BONUS), clearsCamp: village.id }
}

/** The reward times a factor, rounded to whole copper and whole experience. */
const scaledReward = (reward: QuestReward, factor: number): QuestReward => {
  return { copper: Math.round(reward.copper * factor), experience: Math.round(reward.experience * factor) }
}

/**
 * Rolls one new quest: villain, place, name, number of stops, and a seed of its own,
 * rolled in that order.
 */
export const rollQuestOffer = (dice: SeededDice, id: string, library: StoryLibrary): QuestOffer => {
  const villain = dice.pickFrom(library.villains)
  const place = dice.pickFrom(library.places)
  const name = fillBlanks(dice.pickFrom(library.questNames), { place })
  const stops = dice.rollBetween(QUEST_STOPS_MIN, QUEST_STOPS_MAX)
  const seed = rollSeed(dice)
  return { id, name, villain, place, stops, seed, reward: questReward(stops), clearsCamp: null, challengeRating: DEFAULT_CHALLENGE_RATING }
}

/** A new seed for a quest's own dice: a whole number from 0 to 4,294,967,295, like every seed. */
const rollSeed = (dice: SeededDice): number => {
  return Math.floor(dice.next() * 4_294_967_296)
}
