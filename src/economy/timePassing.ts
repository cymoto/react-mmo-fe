/**
 * Time passing: paying income on each tick, and paying for the time the game
 * was closed when it's opened again.
 *
 * Times are in milliseconds since 1970 (like Date.now()), but they always
 * come in on the action, so these rules never read the real clock.
 */
import type { ResumeAction, TickAction } from '../core/actions'
import type { AwayEarnings, GameState } from '../core/gameState'
import { hasAnySupplies, suppliesGained } from '../map/resources'
import { MAX_AWAY_SECONDS } from '../config/map'
import { advanceWorldPayingUpkeep } from './upkeep'
import { copperPerSecond } from './income'
import { MILLISECONDS_PER_SECOND, wholeSecondsBetween } from './seconds'
import { earn } from './wallet'
import { subtractMoney } from './money'

/** Pays income for every whole second since the last tick, and keeps the leftover part of a second. */
export const payIncome = (state: GameState, action: TickAction): GameState => {
  // The device clock went backwards (for example the time zone or clock was changed).
  // Pay nothing and start counting again from the new time.
  if (action.now < state.lastTickAt) {
    return { ...state, lastTickAt: action.now }
  }

  const wholeSeconds = wholeSecondsBetween(state.lastTickAt, action.now)
  return {
    ...earn(state, wholeSeconds * copperPerSecond(state)),
    // Move the clock forward only by the seconds we paid for,
    // so a leftover half second still counts on the next tick.
    lastTickAt: state.lastTickAt + wholeSeconds * MILLISECONDS_PER_SECOND,
  }
}

/**
 * The game was opened again. Pay for the time it was closed, up to 8 hours:
 * the kingdom's own income, plus the last 8 hours on the world map (convoys
 * that arrived bring their copper and supplies too), less the troops' upkeep
 * for those hours. Remember what happened so Home can show a report, and
 * start counting from now.
 */
export const payAwayEarnings = (state: GameState, action: ResumeAction): GameState => {
  const secondsAway = paidSecondsAway(state.lastTickAt, action.now)
  const withIncome = withAwayIncome(state, secondsAway, action.now)
  const worldMovedOn = advanceWorldPayingUpkeep(withMapClockCapped(withIncome, action.now), action.now)
  const report = awayReport(state, worldMovedOn, secondsAway)
  return { ...worldMovedOn, awayEarnings: somethingHappened(report) ? report : null }
}

/** The kingdom's own income for `seconds` away added, with the income clock moved to now. */
const withAwayIncome = (state: GameState, seconds: number, now: number): GameState => {
  return { ...earn(state, seconds * copperPerSecond(state)), lastTickAt: now }
}

/** What changed between closing the game (before) and opening it again (after). */
const awayReport = (before: GameState, after: GameState, seconds: number): AwayEarnings => {
  // The map keeps a running count (tally) of convoys and raids, so what
  // happened while away is the count now minus the count before.
  const tallyBefore = before.map.tally
  const tallyAfter = after.map.tally
  return {
    copper: subtractMoney(after.copper, before.copper),
    seconds,
    supplies: suppliesGained(before.map.supplies, after.map.supplies),
    convoys: tallyAfter.convoysArrived - tallyBefore.convoysArrived,
    robbed: tallyAfter.convoysRobbed - tallyBefore.convoysRobbed,
    raidsBeaten: tallyAfter.raidsBeaten - tallyBefore.raidsBeaten,
    raidsLost: tallyAfter.raidsLost - tallyBefore.raidsLost,
  }
}

/** True when the report has anything worth showing. */
const somethingHappened = (report: AwayEarnings): boolean => {
  const mapEvents = report.convoys + report.robbed + report.raidsBeaten + report.raidsLost
  return report.copper > 0n || mapEvents > 0 || hasAnySupplies(report.supplies)
}

/** Moves the map's clock up to 8 hours before now, so a long time away only counts its last 8 hours. */
const withMapClockCapped = (state: GameState, now: number): GameState => {
  const earliestCounted = now - MAX_AWAY_SECONDS * MILLISECONDS_PER_SECOND
  if (state.map.clock >= earliestCounted) return state
  return { ...state, map: { ...state.map, clock: earliestCounted } }
}

/** Whole seconds between two moments, never below 0 (clock went back) or above the 8-hour cap. */
const paidSecondsAway = (from: number, to: number): number => {
  return Math.min(Math.max(wholeSecondsBetween(from, to), 0), MAX_AWAY_SECONDS)
}
