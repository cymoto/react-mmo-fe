/**
 * The end of an aid quest (the rest is as for any quest, in comingHome.ts):
 * - the ships that sailed with the cargo go back to port, won or lost (the ones sunk or taken are gone),
 * - a quest that came home delivered what's still carried to the kingdom in need, and pays its reward;
 *   a failed one delivered nothing (the cargo is lost, n),
 * - it never counts as a boss win, so it opens no town (n).
 */
import type { GameState } from '../../core/gameState'
import { withPortLog } from '../../port/port'
import type { ActiveQuest, QuestResult } from '../activeQuest'
import type { AidRun } from './aidQuest'

/** The state with the aid quest's ships back in port (nothing changes for a ground quest, which took none). */
export const aidShipsHome = (state: GameState, aid: AidRun | undefined): GameState => {
  if (!aid || aid.ships.length === 0) return state
  const port = withPortLog({ ...state.port, ships: [...state.port.ships, ...aid.ships] }, `The ships that carried aid to ${aid.kingdom} are back in port.`)
  return { ...state, port }
}

/** What the result says reached the kingdom in need: for an aid quest that came home, the kingdom and the cargo; otherwise null. */
export const aidDelivered = (quest: ActiveQuest): QuestResult['aidDelivered'] => {
  return quest.aid ? { kingdom: quest.aid.kingdom, cargo: { ...quest.aid.carried } } : null
}
