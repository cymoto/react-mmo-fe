/**
 * What happens when time passes: a tick while the game is open, and a resume when it's opened again.
 * The rule book (ruleBook.ts) sends the "tick" and "resume" actions here.
 *
 * Each step rolls the seeded dice, so the order of the steps matters: the same
 * order always gives the same rolls.
 */
import type { ResumeAction, TickAction } from './actions'
import type { GameState } from './gameState'
import { payAwayEarnings, payIncome } from '../economy/timePassing'
import { advanceWorldPayingUpkeep } from '../economy/upkeep'
import { refreshInnIfDue } from '../heroes/inn'
import { fillQuestBoard } from '../quests/questBoard'
import { advanceMail } from '../mail/mailClock'

/**
 * A tick (about once a second while the game is open): pay the kingdom's
 * income, move the world map on (convoys, raids) and pay the troops' upkeep,
 * then let the town and the mail catch up. The order matters, since each step rolls the seeded dice.
 */
export function afterTick(state: GameState, action: TickAction): GameState {
  const paid = payIncome(state, action)
  const worldMovedOn = advanceWorldPayingUpkeep(paid, action.now)
  return catchUpTownAndMail(worldMovedOn, action.now)
}

/**
 * The game was opened again: pay for the time away (payAwayEarnings also
 * moves the world map on, up to 8 hours), then let the town and the mail catch up.
 */
export function afterResume(state: GameState, action: ResumeAction): GameState {
  const paid = payAwayEarnings(state, action)
  return catchUpTownAndMail(paid, action.now)
}

/** After time passes: the inn rolls new recruits if due, the quest board fills its empty spots, and new mail arrives. */
function catchUpTownAndMail(state: GameState, now: number): GameState {
  const innRefreshed = refreshInnIfDue(state, now)
  const boardFilled = fillQuestBoard(innRefreshed)
  return advanceMail(boardFilled, now)
}
