/**
 * Vairess's turn with her Fae talents (n): EACH TURN SHE EITHER ATTACKS OR USES ONE TALENT, NEVER
 * BOTH, AND ONLY ONE TALENT. She can walk before, and walk whatever is left of her move after.
 *
 * What she has done so far is kept on her `splitTurn` (see units.ts), dropped at the start of your
 * next turn (newTurn.ts):
 * - a talent sets `talentUsed`, which blocks a second talent and her punch;
 * - her punch sets `slashed` (or a shot sets `shot`), which blocks talents.
 * After a talent her walk so far is locked in (it can't be taken back), like after Noelani's Dash
 * (see ../heroTurn.ts); with no walk left her go is over.
 *
 * Pure: no React, no timers.
 */
import type { Battle } from '../../../battle/battleState'
import { walkRangeLeft } from '../../../battle/board/walkRange'
import { stepsOfThisWalk } from '../../../battle/board/walkSoFar'
import { done } from '../../../battle/turns/actingUnit'
import type { BattleUnit, SplitTurn } from '../../../battle/units'

/** True once the unit has attacked this turn (her punch, or any swing or shot), so a talent is out. */
export const hasAttackedThisTurn = (unit: BattleUnit): boolean => {
  return unit.splitTurn?.slashed === true || unit.splitTurn?.shot === true
}

/** True once the unit has used a Fae talent this turn, so her punch and any other talent are out. */
export const hasUsedTalentThisTurn = (unit: BattleUnit): boolean => {
  return unit.splitTurn?.talentUsed === true
}

/** True while the unit may still use a talent this turn: she hasn't used one, and hasn't attacked. */
export const mayUseTalentThisTurn = (unit: BattleUnit): boolean => {
  return !hasUsedTalentThisTurn(unit) && !hasAttackedThisTurn(unit)
}

/**
 * The unit after using a talent: it's written down, her walk so far is locked in, and she stays ready
 * to walk on (or her go ends when there's no walk left). `battle` is the battle before the talent,
 * so the walk is measured from where she really walked.
 */
export const afterTalent = (battle: Battle, unit: BattleUnit): BattleUnit => {
  const marked = { ...unit, splitTurn: recordTalent(battle, unit) }
  if (walkRangeLeft(marked) === 0) return done(marked)
  return { ...marked, movedFrom: null, moved: false }
}

/** The turn's record with the talent added, and the walk just made counted against her move. */
const recordTalent = (battle: Battle, unit: BattleUnit): SplitTurn => {
  const before = unit.splitTurn
  return {
    shot: before?.shot ?? false,
    slashed: before?.slashed ?? false,
    stepsUsed: (before?.stepsUsed ?? 0) + stepsOfThisWalk(battle, unit),
    ...(before?.shotsFired === undefined ? {} : { shotsFired: before.shotsFired }),
    talentUsed: true,
  }
}
