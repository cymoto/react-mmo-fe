/**
 * Time passing: paying income on each tick, and paying for the time the game
 * was closed when it's opened again.
 */
import type { ResumeAction, TickAction } from '../core/actions'
import type { AwayEarnings, GameState } from '../core/gameState'
import { hasAnySupplies, suppliesGained } from '../map/resources'
import { MAX_AWAY_SECONDS } from '../config/map'
import { advanceWorld } from '../map/worldClock'
import { copperPerSecond } from './income'

const MILLISECONDS_PER_SECOND = 1000

/** Pays income for every whole second since the last tick, and keeps the leftover part of a second. */
export function payIncome(state: GameState, action: TickAction): GameState {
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
 * The game was opened again. Pay for the time it was closed, up to 8 hours:
 * the kingdom's own income, plus the last 8 hours on the world map (convoys
 * that arrived bring their copper and supplies too). Remember what happened
 * so Home can show a report, and start counting from now.
 */
export function payAwayEarnings(state: GameState, action: ResumeAction): GameState {
  const secondsAway = paidSecondsAway(state.lastTickAt, action.now)
  const paid = { ...state, copper: state.copper + secondsAway * copperPerSecond(state), lastTickAt: action.now }
  const after = advanceWorld(withMapClockCapped(paid, action.now), action.now)
  const report = awayReport(state, after, secondsAway)
  return { ...after, awayEarnings: somethingHappened(report) ? report : null }
}

/** What changed between closing the game (before) and opening it again (after). */
function awayReport(before: GameState, after: GameState, seconds: number): AwayEarnings {
  const was = before.map.tally
  const now = after.map.tally
  return {
    copper: after.copper - before.copper,
    seconds,
    supplies: suppliesGained(before.map.supplies, after.map.supplies),
    convoys: now.convoysArrived - was.convoysArrived,
    robbed: now.convoysRobbed - was.convoysRobbed,
    raidsBeaten: now.raidsBeaten - was.raidsBeaten,
    raidsLost: now.raidsLost - was.raidsLost,
  }
}

/** True when the report has anything worth showing. */
function somethingHappened(report: AwayEarnings): boolean {
  const events = report.convoys + report.robbed + report.raidsBeaten + report.raidsLost
  return report.copper > 0 || events > 0 || hasAnySupplies(report.supplies)
}

/** Moves the map's clock up to 8 hours before now, so a long time away only counts its last 8 hours. */
function withMapClockCapped(state: GameState, now: number): GameState {
  const earliest = now - MAX_AWAY_SECONDS * MILLISECONDS_PER_SECOND
  return state.map.clock >= earliest ? state : { ...state, map: { ...state.map, clock: earliest } }
}

/** Whole seconds between two moments, never below 0 (clock went back) or above the 8-hour cap. */
function paidSecondsAway(from: number, to: number): number {
  const wholeSeconds = Math.floor((to - from) / MILLISECONDS_PER_SECOND)
  return Math.min(Math.max(wholeSeconds, 0), MAX_AWAY_SECONDS)
}
