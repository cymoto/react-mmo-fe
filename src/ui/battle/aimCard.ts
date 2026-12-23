/**
 * The plain parts of the aiming card (AimCard.tsx): which attacks go through
 * the aiming game, the steps its game goes through, the aim it sends to the
 * rules (see battle/aimAttempt.ts for how the rules judge it), and what the
 * card says once the shot is fired.
 */
import { needsAim, type AimAttempt, type AimJudgement } from '../../battle/aimAttempt'
import type { SpellId } from '../../battle/spells'
import type { BattleUnit } from '../../battle/units'
import { offCentre, type AimPoint } from './crosshair'

/** A ranged attack the player has picked but not fired yet: the aiming game decides how it goes. */
export interface PendingShot {
  /** The shooter's id. */
  unit: string
  /** The target enemy's id. */
  target: string
}

/**
 * The step the aiming game is on (useAimingGame.ts runs it): aiming, then the result
 * (the aim to send, and how the rules will judge it).
 */
export type AimPhase = { kind: 'aiming' } | { kind: 'result'; aim: AimAttempt; judgement: AimJudgement }

/** How the shot went, once it's fired or the time ran out (null while still aiming). */
export function aimJudgementOf(phase: AimPhase): AimJudgement | null {
  return phase.kind === 'result' ? phase.judgement : null
}

/** The aim to send, once it's fired or the time ran out (null while still aiming). */
export function aimAttemptOf(phase: AimPhase): AimAttempt | null {
  return phase.kind === 'result' ? phase.aim : null
}

/** The card's title, like "Robin takes aim at Skeleton". */
export function aimTitle(shooter: BattleUnit, target: BattleUnit): string {
  return `${shooter.name} takes aim at ${target.name}`
}

/** How far off a shot that was never fired counts as: well off the target, and a plain number so it can be saved and sent. */
const NOT_FIRED_OFF_CENTRE = 99

/** True for a move that goes through the aiming game first: a normal attack with a weapon that reaches further than 1. */
export function needsAimingGame(unit: BattleUnit, move: 'attack' | SpellId): boolean {
  return move === 'attack' && needsAim(unit)
}

/** The aim when the player fired with the crosshair at `point`. */
export function firedAt(point: AimPoint): AimAttempt {
  return { offCentre: offCentre(point) }
}

/** The aim when time ran out before the player fired: a miss. */
export function notFired(): AimAttempt {
  return { offCentre: NOT_FIRED_OFF_CENTRE }
}

/** The command that fires the pending shot, with how the aiming game went (the quest and player are filled in when it's sent). */
export function shotActionFor(shot: PendingShot, aim: AimAttempt): Record<string, unknown> {
  return { type: 'attackUnit', unit: shot.unit, target: shot.target, aim }
}

/** What the card says over the target once the shot is fired. */
export function aimResultText(judgement: AimJudgement): string {
  if (judgement.missed) return 'Missed!'
  return judgement.power > 1 ? 'Bullseye!' : 'On target!'
}
