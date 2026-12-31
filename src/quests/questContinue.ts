/**
 * Moving on after a stop: the player has read what happened and presses "Continue".
 *
 * The quest then goes one of three ways:
 * - home, after the last stop, or once everyone (or your own character) has fallen (see comingHome.ts),
 * - into the battle, at the last stop (see battleStop.ts),
 * - on to the next event stop (see eventStop.ts).
 * An aid quest goes by its route's plan instead (see aid/aidStops.ts), and ends as soon as it has failed.
 * A unique hero's quest goes by its written scenes instead (see src/uniqueHeroes/quests/questScenes.ts):
 * there "Continue" only comes after one of its set battles.
 * An expedition goes its own way too: into a fight a choice started, back to a scouted site, or on
 * (see expeditions/expeditionContinue.ts).
 */
import type { ContinueQuestAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { questFailed, type ActiveQuest } from './activeQuest'
import { isBattleStop, withBattle } from './battleStop'
import { comeHome } from './comingHome'
import { setUpEventStop } from './eventStop'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'
import { aidFailed } from './aid/aidQuest'
import { setUpAidStop } from './aid/aidStops'
import { continueUniqueQuest } from '../uniqueHeroes/quests/questScenes'
import { UNIQUE_QUESTS } from '../uniqueHeroes/quests/questBook'
import { continueExpedition } from './expeditions/expeditionContinue'
import type { UniqueQuest } from '../uniqueHeroes/quests/questTypes'

/** After a choice (or a battle): on to the next stop, or home after the last one. */
export const continueQuest = (
  state: GameState,
  action: ContinueQuestAction,
  library: StoryLibrary = STORY,
  uniqueQuests: Record<string, UniqueQuest> = UNIQUE_QUESTS,
): GameState => {
  const quest = state.activeQuest
  // "Continue" only works once this stop has an outcome to read.
  if (!quest || quest.id !== action.quest || quest.outcome === null) return state
  if (quest.unique) return continueUniqueQuest(state, quest, uniqueQuests)
  if (quest.expedition) return continueExpedition(state, quest, library)

  const stopsDone = quest.stopsDone + 1
  if (isQuestOver(quest, stopsDone, state.playerHeroId)) return comeHome(state, quest)
  const leaving = { ...quest, stopsDone, outcome: null, battle: null }
  return { ...state, activeQuest: quest.aid ? setUpAidStop(leavingSea(leaving), state, library) : nextUsualStop(leaving, state, library) }
}

/** A usual quest's next stop: the battle at the last stop, an event before it. */
const nextUsualStop = (leaving: ActiveQuest, state: GameState, library: StoryLibrary): ActiveQuest => {
  return isBattleStop(leaving.stopsDone, leaving.stops) ? withBattle(leaving, state.adventurers, library, state.playerHeroId) : setUpEventStop(leaving, state, library)
}

/** An aid quest leaving a stop leaves its sea fight behind too (it was only kept so the screen could show how it ended). */
const leavingSea = (quest: ActiveQuest): ActiveQuest => {
  return { ...quest, aid: { ...quest.aid!, seaBattle: null } }
}

/**
 * The quest ends after its last stop, or as soon as it has failed (the whole party, or your own
 * character, has fallen; or an aid quest lost a battle or all its cargo).
 */
const isQuestOver = (quest: ActiveQuest, stopsDone: number, playerHeroId: string | null): boolean => {
  return stopsDone >= quest.stops || questFailed(quest, playerHeroId) || aidFailed(quest.aid)
}
