/**
 * "Continue" on an expedition (n), once the player has read what happened at a stop. It goes,
 * in this order:
 * - home empty-handed, if the trip failed: everyone (or your own character) fell, or a fight was lost,
 * - on to the next stop after a won fight,
 * - into the fight a choice started (the stop isn't behind the party until it's over),
 * - back to the same site after scouting, with the choices scouting unlocked,
 * - on to the next stop (the last one a haul event), or home with the haul after the last stop.
 */
import type { GameState } from '../../core/gameState'
import { questFailed, type ActiveQuest } from '../activeQuest'
import type { StoryLibrary } from '../story/types'
import { withExpeditionBattle } from './expeditionBattle'
import { comeHomeFromExpedition } from './expeditionHome'
import { setUpExpeditionStop, showSiteAgain } from './expeditionStops'

/** After a stop's outcome (or a fight) on an expedition: where the trip goes next (see the top of this file). */
export const continueExpedition = (state: GameState, quest: ActiveQuest, library: StoryLibrary): GameState => {
  const expedition = quest.expedition!
  if (questFailed(quest, state.playerHeroId) || quest.battle?.result === 'lost') return comeHomeFromExpedition(state, quest, true)
  if (quest.battle) return nextStop(state, quest, library)
  if (expedition.fight) return { ...state, activeQuest: withExpeditionBattle(quest, state) }
  if (expedition.again) return { ...state, activeQuest: showSiteAgain(quest, state) }
  return nextStop(state, quest, library)
}

/** The stop is behind the party: home with the haul after the last one, otherwise the next stop. */
const nextStop = (state: GameState, quest: ActiveQuest, library: StoryLibrary): GameState => {
  const stopsDone = quest.stopsDone + 1
  if (stopsDone >= quest.stops) return comeHomeFromExpedition(state, quest, false)
  const leaving = { ...quest, stopsDone, outcome: null, battle: null }
  return { ...state, activeQuest: setUpExpeditionStop(leaving, state, library) }
}
