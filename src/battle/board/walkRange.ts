/**
 * How far a unit can still walk this turn. Almost always its whole move (see currentMoveRange
 * in haste.ts), but the default captain on a ship's deck can walk part of his move, use one weapon,
 * then walk the rest before using the other (see boarding/captainTurn.ts): he only gets the steps left.
 */
import { currentMoveRange } from '../statusEffects/haste'
import type { BattleUnit } from '../units'

/** The tiles the unit may still walk this turn: its move (with Haste or slow), less what it already walked before acting. */
export const walkRangeLeft = (unit: BattleUnit): number => {
  return Math.max(0, currentMoveRange(unit) - (unit.splitTurn?.stepsUsed ?? 0))
}
