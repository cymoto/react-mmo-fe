/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * Rules here never touch React, timers, Math.random or the real clock.
 * The time always comes in on the action ("now"), so the same action
 * always gives the same result. That keeps the rules easy to test and
 * lets a server run them later.
 */
import type { Action, ResumeAction, TickAction } from './actions'
import type { GameState } from './gameState'
import { copperPerSecond } from './income'

const MILLISECONDS_PER_SECOND = 1000

/** Returns the state after the action. The state passed in is never changed. */
export function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'tick':
      return payIncome(state, action)
    case 'resume':
      return resumeGame(state, action)
  }
}

/** Pays income for every whole second since the last tick, and keeps the leftover part of a second. */
function payIncome(state: GameState, action: TickAction): GameState {
  const elapsed = action.now - state.lastTickAt

  // The device clock went backwards (for example the time zone or clock was changed).
  // Pay nothing and start counting again from the new time.
  if (elapsed < 0) {
    return { ...state, lastTickAt: action.now }
  }

  const wholeSeconds = Math.floor(elapsed / MILLISECONDS_PER_SECOND)
  return {
    ...state,
    copper: state.copper + wholeSeconds * copperPerSecond(state),
    // Move the clock forward only by the seconds we paid for,
    // so a leftover half second still counts on the next tick.
    lastTickAt: state.lastTickAt + wholeSeconds * MILLISECONDS_PER_SECOND,
  }
}

/**
 * The game was opened again. For now it simply starts counting from now.
 * Phase 2 adds "away earnings" here: pay for the time the game was closed.
 */
function resumeGame(state: GameState, action: ResumeAction): GameState {
  return { ...state, lastTickAt: action.now }
}
