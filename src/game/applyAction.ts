/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * Rules here never touch React, timers, Math.random or the real clock.
 * The time always comes in on the action ("now"), so the same action
 * always gives the same result. That keeps the rules easy to test and
 * lets a server run them later.
 */
import type { Action, BuyBuildingAction, ResumeAction, TickAction } from './actions'
import { nextBuildingCost } from './buildings'
import type { GameState } from './gameState'
import { copperPerSecond } from './income'

const MILLISECONDS_PER_SECOND = 1000

/** Away earnings stop counting after this long, so leaving for a week isn't worth a week. */
export const MAX_AWAY_SECONDS = 8 * 60 * 60

/** Returns the state after the action. The state passed in is never changed. */
export function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'tick':
      return payIncome(state, action)
    case 'resume':
      return payAwayEarnings(state, action)
    case 'buyBuilding':
      return buyBuilding(state, action)
    case 'dismissAwayEarnings':
      return { ...state, awayEarnings: null }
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
 * The game was opened again. Pay for the time it was closed, up to 8 hours,
 * remember what was paid so Home can show it, and start counting from now.
 */
function payAwayEarnings(state: GameState, action: ResumeAction): GameState {
  const secondsAway = paidSecondsAway(state.lastTickAt, action.now)
  const earned = secondsAway * copperPerSecond(state)
  return {
    ...state,
    copper: state.copper + earned,
    lastTickAt: action.now,
    awayEarnings: earned > 0 ? { copper: earned, seconds: secondsAway } : null,
  }
}

/** Whole seconds between two moments, never below 0 (clock went back) or above the 8-hour cap. */
function paidSecondsAway(from: number, to: number): number {
  const wholeSeconds = Math.floor((to - from) / MILLISECONDS_PER_SECOND)
  return Math.min(Math.max(wholeSeconds, 0), MAX_AWAY_SECONDS)
}

/** Buys one building if the player has enough copper. Otherwise nothing changes. */
function buyBuilding(state: GameState, action: BuyBuildingAction): GameState {
  const cost = nextBuildingCost(state, action.building)
  if (state.copper < cost) {
    return state
  }
  return {
    ...state,
    copper: state.copper - cost,
    buildings: { ...state.buildings, [action.building]: state.buildings[action.building] + 1 },
  }
}
