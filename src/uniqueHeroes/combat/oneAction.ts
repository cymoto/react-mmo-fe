/**
 * One action a turn (Vairess, n): "she can only attack or spell in a turn, not both, only 1 spell".
 * Each turn she either punches (see lunge.ts) or uses one Fae talent (see talents/), never both,
 * and only one of either. She can still walk before and after it.
 *
 * What she has done is kept on her unit's turn record (`splitTurn`, see src/battle/units.ts):
 * - `splitTurn.attacked` is set by a punch,
 * - `splitTurn.talentUsed` is set by a talent.
 * - `splitTurn.guarded` is set by Penelope's Bodyguard (see bodyguard.ts; n: guard OR attack).
 * Any one of them uses up her action until your next turn (newTurn.ts drops the record). heroTurn.ts sets
 * them: afterHeroAction(battle, unit, 'punch'), (..., 'talent') or (..., 'guard').
 *
 * Penelope (n: "guard OR attack") has the same rule with her spiked club: a smash marks `attacked`
 * (markedAttacked below, from attackUnit in playerTurn.ts), so Bodyguard can't follow it.
 *
 * Only the types are imported here, so any battle file can ask without a loop of imports.
 * Pure: no React, no timers.
 */
import type { BattleUnit, SplitTurn } from '../../battle/units'

/** True once the unit has punched (attacked) this turn. */
export const hasAttackedThisTurn = (unit: BattleUnit): boolean => {
  return unit.splitTurn?.attacked === true
}

/** True once the unit has used a Fae talent this turn. */
export const hasUsedTalentThisTurn = (unit: BattleUnit): boolean => {
  return unit.splitTurn?.talentUsed === true
}

/** True once the unit has used Bodyguard this turn (Penelope). */
export const hasGuardedThisTurn = (unit: BattleUnit): boolean => {
  return unit.splitTurn?.guarded === true
}

/** True while the unit's one action this turn is still free: no attack, no talent and no Bodyguard yet. */
export const hasActionLeft = (unit: BattleUnit): boolean => {
  return !hasAttackedThisTurn(unit) && !hasUsedTalentThisTurn(unit) && !hasGuardedThisTurn(unit)
}

/** A turn record with nothing done yet, for a unit that has none. */
const NOTHING_DONE: SplitTurn = { shot: false, slashed: false, stepsUsed: 0 }

/** The unit with its attack this turn written down (splitTurn.attacked), keeping the rest of its record. */
export const markedAttacked = (unit: BattleUnit): BattleUnit => {
  return { ...unit, splitTurn: { ...(unit.splitTurn ?? NOTHING_DONE), attacked: true } }
}
