/**
 * A unique hero's split turn, like the default captain's (see src/battle/boarding/captainTurn.ts):
 * - Noelani (n) can shoot twice, at the same enemy or two different ones, and Dash, and walk
 *   between and after them.
 * - Vairess (n) can punch once (with its lunge, see lunge.ts) or use one Fae talent, never both
 *   (see oneAction.ts), and walk before and after.
 * - Penelope (n) either attacks or uses Bodyguard (see bodyguard.ts), and may walk what's left after Bodyguard.
 * What they have done so far is kept on them (`splitTurn`, see units.ts) and dropped at the start of
 * your next turn (newTurn.ts).
 *
 * After each action the walk made before it is counted against the move and can't be taken back
 * any more; they may walk whatever is left. Their go only ends when they wait, or when there is
 * nothing left to do: no shots, no walk, no Dash (Dash then waits 3 of her turns, n; see dashWait.ts),
 * and no punch or talent left.
 *
 * Pure: no React, no timers.
 */
import type { Battle } from '../../battle/battleState'
import { walkRangeLeft } from '../../battle/board/walkRange'
import { stepsOfThisWalk } from '../../battle/board/walkSoFar'
import { done } from '../../battle/turns/actingUnit'
import type { BattleUnit, SplitTurn } from '../../battle/units'
import { shotsLeft } from './twinPistolsReach'
import { dashOf, hasFists, hasTalents } from './uniqueHeroUnit'
import { dashTurnsToWait } from './dashWait'
import { hasActionLeft } from './oneAction'

/** What she just did: fired one shot, dashed, punched (Vairess), used a Fae talent (Vairess) or used Bodyguard (Penelope). */
export type HeroAction = 'shot' | 'dash' | 'punch' | 'talent' | 'guard'

/** True if the unit has Dash and it isn't waiting after her last one (see dashWait.ts). */
export const hasDashLeft = (unit: BattleUnit): boolean => {
  return dashOf(unit) !== undefined && dashTurnsToWait(unit) === 0
}

/**
 * The unit after one shot, Dash, punch or talent: what it did is written down, its walk so far is locked in, and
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
  const attacked = before?.attacked === true || action === 'punch'
  const talentUsed = before?.talentUsed === true || action === 'talent'
  const guarded = before?.guarded === true || action === 'guard'
  return {
    shot: shotsFired > 0,
    slashed: false,
    stepsUsed: (before?.stepsUsed ?? 0) + stepsOfThisWalk(battle, unit),
    shotsFired,
    // Only written once true, so Noelani's record stays as it always was.
    ...(attacked ? { attacked } : {}),
    ...(talentUsed ? { talentUsed } : {}),
    ...(guarded ? { guarded } : {}),
  }
}

/** True when the unit has no shots, no walk, no Dash and no punch or talent left this turn. */
const nothingLeftToDo = (unit: BattleUnit): boolean => {
  return shotsLeft(unit) === 0 && walkRangeLeft(unit) === 0 && !hasDashLeft(unit) && !hasPunchOrTalentLeft(unit)
}

/** True for a unit with fists or Fae talents (Vairess) whose one action this turn is still free (see oneAction.ts). */
const hasPunchOrTalentLeft = (unit: BattleUnit): boolean => {
  return (hasFists(unit) || hasTalents(unit)) && hasActionLeft(unit)
}
