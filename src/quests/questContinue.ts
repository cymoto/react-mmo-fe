/**
 * Moving on after a stop: the player has read what happened and presses "Continue".
 *
 * The quest then goes one of three ways:
 * - home, after the last stop, or once everyone (or your own character) has fallen (see comingHome.ts),
 * - into the battle, at the last stop (see battleStop.ts),
 * - on to the next event stop (see eventStop.ts).
 */
import type { ContinueQuestAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { questFailed, type ActiveQuest } from './activeQuest'
import { isBattleStop, withBattle } from './battleStop'
import { comeHome } from './comingHome'
import { setUpEventStop } from './eventStop'
import { STORY } from './story/library'
import type { StoryLibrary } from './story/types'

/** After a choice (or a battle): on to the next stop, or home after the last one. */
export const continueQuest = (state: GameState, action: ContinueQuestAction, library: StoryLibrary = STORY): GameState => {
  const quest = state.activeQuest
  // "Continue" only works once this stop has an outcome to read.
  if (!quest || quest.id !== action.quest || quest.outcome === null) return state

  const stopsDone = quest.stopsDone + 1
  if (isQuestOver(quest, stopsDone, state.playerHeroId)) return comeHome(state, quest)
  const leaving = { ...quest, stopsDone, outcome: null, battle: null }
  const nextStop = isBattleStop(stopsDone, quest.stops)
    ? withBattle(leaving, state.adventurers, library, state.playerHeroId)
    : setUpEventStop(leaving, state, library)
  return { ...state, activeQuest: nextStop }
}

/** The quest ends after its last stop, or as soon as it has failed (the whole party, or your own character, has fallen). */
const isQuestOver = (quest: ActiveQuest, stopsDone: number, playerHeroId: string | null): boolean => {
  return stopsDone >= quest.stops || questFailed(quest, playerHeroId)
}
