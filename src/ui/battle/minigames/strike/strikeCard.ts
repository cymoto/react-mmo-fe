/**
 * The plain parts of the strike card (StrikeCard.tsx): which attacks go
 * through the strike game, the steps its game goes through, the strike it
 * sends to the rules (see battle/strikeAttempt.ts for how the rules judge
 * it), and what the card says once the marker is stopped.
 */
import { needsStrike, type StrikeAttempt, type StrikeJudgement } from '../../../../battle/minigames/strikeAttempt'
import type { SpellId } from '../../../../battle/magic/spells'
import type { BattleUnit } from '../../../../battle/units'

/** A melee attack the player has picked but not swung yet: the strike game decides how hard it lands. */
export interface PendingStrike {
  /** The attacker's id. */
  unit: string
  /** The target enemy's id. */
  target: string
}

/** The step the strike game is on (useStrikeGame.ts runs it): the marker moving, then the result (the strike to send and how the rules will judge it). */
export type StrikePhase = { kind: 'swinging' } | { kind: 'result'; strike: StrikeAttempt; judgement: StrikeJudgement }

/** Where a strike that was never stopped counts as: the very end of the bar (red, a weak hit). */
const NOT_STOPPED_POSITION = 1

/** True for a move that goes through the strike game first: a normal attack with a weapon that reaches only the next tile. */
export const needsStrikeGame = (unit: BattleUnit, move: 'attack' | 'pistol' | 'dash' | SpellId): boolean => {
  return move === 'attack' && needsStrike(unit)
}

/** The strike when the player stopped the marker at `position` (-1 to 1). */
export const stoppedAt = (position: number): StrikeAttempt => {
  return { position }
}

/** The strike when time ran out before the player stopped the marker: a weak hit. */
export const notStopped = (): StrikeAttempt => {
  return { position: NOT_STOPPED_POSITION }
}

/** The strike to send, once the marker is stopped or the time ran out (null while it's still moving). */
export const strikeAttemptOf = (phase: StrikePhase): StrikeAttempt | null => {
  return phase.kind === 'result' ? phase.strike : null
}

/** How the strike went, once it's over (null while the marker is still moving). */
export const strikeJudgementOf = (phase: StrikePhase): StrikeJudgement | null => {
  return phase.kind === 'result' ? phase.judgement : null
}

/** The command that makes the pending attack, with how the strike game went (the quest and player are filled in when it's sent). */
export const strikeActionFor = (pending: PendingStrike, strike: StrikeAttempt): Record<string, unknown> => {
  return { type: 'attackUnit', unit: pending.unit, target: pending.target, strike }
}

/** The card's title, like "Bram swings at Skeleton". */
export const strikeTitle = (attacker: BattleUnit, target: BattleUnit): string => {
  return `${attacker.name} swings at ${target.name}`
}

/** What the card says over the target once the marker stops: one line per zone. */
export const strikeResultText = (judgement: StrikeJudgement): string => {
  if (judgement.zone === 'green') return 'Great hit!'
  if (judgement.zone === 'yellow') return 'Solid hit'
  return 'Weak hit...'
}
