/**
 * Every unique hero's quest, by id, and which one each hero offers next.
 *
 * A unique hero offers the quests of their chain (questChain in src/config/uniqueHeroes.ts)
 * one at a time, in order, until they've joined. The next one is always on the Quest board
 * (n: "on the Quest board from the start"); nothing about it is rolled, so it isn't kept in
 * the board's saved list: the board works it out from the hero's progress each time.
 */
import { UNIQUE_HEROES, UNIQUE_HERO_IDS, type UniqueHeroId } from '../../config/uniqueHeroes'
import type { GameState } from '../../core/gameState'
import { progressOf } from '../uniqueHeroes'
import { NOELANI_QUEST_1 } from './noelaniQuests'
import type { UniqueQuest } from './questTypes'

/** Every unique hero quest, by its id. A new quest goes here and in its hero's questChain. */
export const UNIQUE_QUESTS: Record<string, UniqueQuest> = {
  [NOELANI_QUEST_1.id]: NOELANI_QUEST_1,
}

/** The quest with this id, or undefined. */
export const uniqueQuestById = (questId: string): UniqueQuest | undefined => {
  // Object.hasOwn so an id like "toString" (from a saved game or a sent action) finds nothing.
  return Object.hasOwn(UNIQUE_QUESTS, questId) ? UNIQUE_QUESTS[questId] : undefined
}

/** The unique hero's next quest: the first of their chain not won yet, or null once they've joined (or the chain is done). */
export const nextQuestFor = (state: GameState, heroId: UniqueHeroId): UniqueQuest | null => {
  const progress = progressOf(state, heroId)
  if (progress.recruited) return null
  const questId = UNIQUE_HEROES[heroId].questChain[progress.questsDone]
  return (questId && uniqueQuestById(questId)) || null
}

/** Each unique hero's next quest, in the config's order, for the Quest board. */
export const uniqueQuestsOnOffer = (state: GameState): UniqueQuest[] => {
  return UNIQUE_HERO_IDS.map((heroId) => nextQuestFor(state, heroId)).filter((quest): quest is UniqueQuest => quest !== null)
}
