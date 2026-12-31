/**
 * Noelani's turn (n): she can shoot twice, at the same enemy or two different ones, and Dash, and
 * walk between and after them, like the default captain's split turn (see
 * src/battle/boarding/captainTurn.ts). What she has done so far is kept on her (`splitTurn`, see
 * units.ts) and dropped at the start of your next turn (newTurn.ts).
 *
 * After each shot or Dash the walk she made before it is counted against her move and can't be
 * taken back any more; she may walk whatever is left. Her go only ends when she waits, or when she
 * has nothing left to do: no shots, no walk and no Dash left (Dash then waits 3 of her turns, n; see dashWait.ts).
 *
 * Pure: no React, no timers.
 */
import type { Battle } from '../../battle/battleState'
import { walkRangeLeft } from '../../battle/board/walkRange'
import { stepsOfThisWalk } from '../../battle/board/walkSoFar'
import { done } from '../../battle/turns/actingUnit'
import type { BattleUnit, SplitTurn } from '../../battle/units'
import { shotsLeft } from './twinPistolsReach'
import { dashOf } from './uniqueHeroUnit'
import { dashTurnsToWait } from './dashWait'

/** What she just did: fired one shot, or dashed. */
export type HeroAction = 'shot' | 'dash'

/** True if the unit has Dash and it isn't waiting after her last one (see dashWait.ts). */
export const hasDashLeft = (unit: BattleUnit): boolean => {
  return dashOf(unit) !== undefined && dashTurnsToWait(unit) === 0
}

/**
 * The unit after one shot or Dash: what it did is written down, its walk so far is locked in, and
 * it stays ready (unless there's nothing left it could do, see the top of this file).
 * `battle` is the battle before the action, so the walk is measured from where it really walked.
 */
export const afterHeroAction = (battle: Battle, unit: BattleUnit, action: HeroAction): BattleUnit => {
  const marked = { ...unit, splitTurn: recordAfter(battle, unit, action) }
  if (nothingLeftToDo(marked)) return done(marked)
  return { ...marked, movedFrom: null, moved: walkRangeLeft(marked) === 0 }
}

/** The turn's record with this action added, and the walk just made counted against the unit's move. */
const recordAfter = (battle: Battle, unit: BattleUnit, action: HeroAction): SplitTurn => {
  const before = unit.splitTurn
  const shotsFired = (before?.shotsFired ?? 0) + (action === 'shot' ? 1 : 0)
  return {
    shot: shotsFired > 0,
    slashed: false,
    stepsUsed: (before?.stepsUsed ?? 0) + stepsOfThisWalk(battle, unit),
    shotsFired,
  }
}

/** True when the unit has no shots, no walk and no Dash left this turn. */
const nothingLeftToDo = (unit: BattleUnit): boolean => {
  return shotsLeft(unit) === 0 && walkRangeLeft(unit) === 0 && !hasDashLeft(unit)
}
