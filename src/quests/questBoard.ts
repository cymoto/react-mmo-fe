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
 *
 * Each town that is still locked (see map/townUnlocks.ts) always has one usual quest on the
 * board that names it: winning that quest opens the town. A usual quest left without a
 * town takes one first, so the board keeps its usual size when it can; when more towns
 * are locked than the board has usual quests, extra quests are added for them.
 *
 * The quests themselves, and the numbers, are data: src/quests/kinds/data/bossQuests.json
 * (see the README.md beside it). A quest there can pin down its villain, town, stops,
 * reward and challenge rating; whatever it leaves out is rolled here.
 */
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { fillBlanks } from './story/fillBlanks'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'
import { QUEST_BOARD_SIZE, QUEST_STOPS_MIN, QUEST_STOPS_MAX, CAMP_QUEST_REWARD_BONUS } from '../config/quests'
import { campQuestName } from '../map/raids/banditCamps'
import type { Village } from '../map/villages'
import { isVillageOpen, lockedTownIds } from '../map/townUnlocks'
import type { AidDetails } from './aid/aidQuest'
import { BOSS_QUEST_KIND } from './kinds/questKinds'
import type { BossQuestKind, BossQuestTemplate } from './kinds/bossQuestKind'
import { pickWeighted } from './story/weightedPick'
import { rollSeed } from './rollSeed'

// These numbers live in the config files (src/config/), so they're easy to change.
export { QUEST_BOARD_SIZE, QUEST_STOPS_MIN, QUEST_STOPS_MAX }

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
  /**
   * The locked town winning this quest opens: a village id like "v2", or "port" (PORT_TOWN_ID,
   * see map/townUnlocks.ts). Only usual boss quests have one; left out on any other quest.
   */
  unlocks?: string
}

/** The reward for a quest with this many stops, by the kind's per-stop copper and experience (bossQuests.json). */
export const questReward = (stops: number, kind: BossQuestKind = BOSS_QUEST_KIND): QuestReward => {
  return { copper: stops * kind.rewardPerStop.copper, experience: stops * kind.rewardPerStop.experience }
}

/**
 * Adds new quests until the board has its usual number, plus one quest for each
 * bandit camp that doesn't have one yet, and makes sure every locked town has a usual
 * quest naming it (see the top of this file). A board with nothing to add gives back the same state.
 * New quests are rolled with the game's dice: the usual ones first, then the camp ones,
 * then any extra ones for locked towns. Naming a town rolls no dice, so the usual quests
 * roll just as they did before towns had quests.
 */
export const fillQuestBoard = (state: GameState, library: StoryLibrary = STORY, kind: BossQuestKind = BOSS_QUEST_KIND): GameState => {
  // First the quests already on the board take any town that has no quest.
  const onBoard = giveTownsToPlainQuests(state.questOffers, townsWithoutAQuest(state))
  const missing = missingUsualQuests(onBoard.offers)
  const camps = campsWithoutAQuest(state)
  // Towns still without a quest once the missing usual quests take one each.
  const extra = Math.max(0, onBoard.townsLeft.length - missing)
  if (missing === 0 && camps.length === 0 && extra === 0) return onBoard.offers === state.questOffers ? state : { ...state, questOffers: onBoard.offers }

  const dice = new SeededDice(state.seed)
  const newOffers: QuestOffer[] = []
  // Quest ids count up from the game's next quest number: q4, q5, q6...
  const rollNext = () => rollQuestOffer(dice, `q${state.nextQuestNumber + newOffers.length}`, library, kind)
  for (let i = 0; i < missing; i++) newOffers.push(rollNext())
  for (const village of camps) newOffers.push(campQuest(rollNext(), village))
  for (let i = 0; i < extra; i++) newOffers.push(rollNext())
  return {
    ...state,
    questOffers: [...onBoard.offers, ...giveTownsToPlainQuests(newOffers, onBoard.townsLeft).offers],
    nextQuestNumber: state.nextQuestNumber + newOffers.length,
    seed: dice.seed,
  }
}

/** True for a usual quest: not one to clear a bandit camp, and not an aid quest. */
const isUsualQuest = (offer: QuestOffer): boolean => {
  return offer.clearsCamp === null && !offer.aid
}

/** How many usual quests (not camp or aid quests) the board is short of QUEST_BOARD_SIZE. */
const missingUsualQuests = (offers: readonly QuestOffer[]): number => {
  return Math.max(0, QUEST_BOARD_SIZE - offers.filter(isUsualQuest).length)
}

/** The locked towns (see map/townUnlocks.ts) that no quest on the board, or the quest under way, opens. */
const townsWithoutAQuest = (state: GameState): string[] => {
  const named = (townId: string) => state.questOffers.some((offer) => offer.unlocks === townId) || state.activeQuest?.unlocks === townId
  return lockedTownIds(state.map).filter((townId) => !named(townId))
}

/** Quests after handing out towns, and the towns no quest could take. */
interface TownsHandedOut {
  /** The same list (the very same one, when no town was handed out), with some quests now naming a town. */
  offers: QuestOffer[]
  townsLeft: string[]
}

/** Gives the towns, in order, to the usual quests that name no town yet, in board order; camp and aid quests never take one. */
const giveTownsToPlainQuests = (offers: QuestOffer[], towns: readonly string[]): TownsHandedOut => {
  const townsLeft = [...towns]
  const takesATown = (offer: QuestOffer) => isUsualQuest(offer) && offer.unlocks === undefined && townsLeft.length > 0
  if (!offers.some(takesATown)) return { offers, townsLeft }
  // shift() takes the first town off the list, so each town goes to one quest.
  const named = offers.map((offer) => (takesATown(offer) ? { ...offer, unlocks: townsLeft.shift()! } : offer))
  return { offers: named, townsLeft }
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
 * Rolls one new quest: villain, place, which quest of the list (by weight), number of stops,
 * and a seed of its own, rolled in that order. Then whatever the quest pins down in
 * bossQuests.json (its villain, town, stops, reward or challenge rating) takes the place
 * of what was rolled. The dice roll the same either way, so a quest that pins things down
 * never changes the rolls that come after it.
 */
export const rollQuestOffer = (dice: SeededDice, id: string, library: StoryLibrary, kind: BossQuestKind = BOSS_QUEST_KIND): QuestOffer => {
  const rolledVillain = dice.pickFrom(library.villains)
  const rolledPlace = dice.pickFrom(library.places)
  const quest = pickQuestTemplate(kind.quests, dice)
  const rolledStops = dice.rollBetween(kind.stops.min, kind.stops.max)
  const seed = rollSeed(dice)
  const place = quest.place ?? rolledPlace
  const stops = quest.stops ?? rolledStops
  return {
    id,
    name: fillBlanks(quest.name, { place }),
    villain: quest.villain ?? rolledVillain,
    place,
    stops,
    seed,
    reward: { ...questReward(stops, kind), ...quest.reward },
    clearsCamp: null,
    challengeRating: quest.challengeRating ?? kind.challengeRating,
  }
}

/**
 * One quest from the list, by weight, with one roll of the dice. When every weight is 1
 * this picks just what dice.pickFrom would, so games saved before the list had weights
 * roll the same quests.
 */
const pickQuestTemplate = (quests: readonly BossQuestTemplate[], dice: SeededDice): BossQuestTemplate => {
  // The data check makes sure some quest has a weight above 0; the fallback only keeps a broken file from crashing.
  return pickWeighted(quests, (quest) => quest.weight, dice) ?? { name: 'a quest for {place}', weight: 1 }
}
