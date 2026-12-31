/**
 * The wait between Noelani's Dashes (n: "only let noelani dash once every 3 turns").
 *
 * When she dashes, her battle unit gets `dashWait` set to the config's `dash.cooldownTurns` (3). At the
 * start of each of your turns it goes down by one (newTurn.ts calls countDownDashWait), and once it
 * reaches 0 it is dropped and Dash is ready again. So a Dash on turn 1 is back on turn 4.
 *
 * Only the config and types are used here, so the turn code can call this without a loop of imports.
 * Pure: no React, no timers.
 */
import type { BattleUnit } from '../../battle/units'
import { dashOf } from './uniqueHeroUnit'

/** How many more of her turns until the unit can Dash again (0 when it's ready, or for a unit without Dash). */
export const dashTurnsToWait = (unit: BattleUnit): number => {
  return unit.dashWait ?? 0
}

/** The unit right after a Dash: the wait starts at the config's `cooldownTurns` (no wait at all when that is 0). */
export const startDashWait = (unit: BattleUnit): BattleUnit => {
  const cooldown = dashOf(unit)?.cooldownTurns ?? 0
  return cooldown > 0 ? { ...unit, dashWait: cooldown } : unit
}

/** The unit at the start of a new turn: one turn less to wait, and the wait dropped once it's over. */
export const countDownDashWait = (unit: BattleUnit): BattleUnit => {
  if (unit.dashWait === undefined) return unit
  // "dashWait: _over" takes the field out; the rest of the unit is kept as `rest`.
  const { dashWait: _over, ...rest } = unit
  const left = unit.dashWait - 1
  return left > 0 ? { ...rest, dashWait: left } : rest
}
