/**
 * The plain parts of the aiming card (AimCard.tsx): which attacks go through
 * the aiming game, the steps its game goes through, the aim it sends to the
 * rules (see battle/aimAttempt.ts for how the rules judge it), and what the
 * card says once the shot is fired.
 */
import { needsAim, type AimAttempt, type AimJudgement } from '../../../../battle/minigames/aimAttempt'
import type { SpellId } from '../../../../battle/magic/spells'
import type { BattleUnit } from '../../../../battle/units'
import type { AimPoint } from './aimWaves'
import { offCentre } from './shotChecks'

/** A ranged attack the player has picked but not fired yet: the aiming game decides how it goes. */
export interface PendingShot {
  /** The shooter's id. */
  unit: string
  /** The target enemy's id. */
  target: string
  /** True for the default captain's pistol shot (his Shoot, apart from his sword; see battle/boarding/captainTurn.ts). */
  pistol?: boolean
}

/**
 * The step the aiming game is on (useAimingGame.ts runs it): aiming (the first shot, or
 * the second after a miss), a moment saying the first shot missed ("retry"), then the
 * result (the aim to send, and how the rules will judge it).
 */
export type AimPhase =
  | { kind: 'aiming'; second: boolean }
  | { kind: 'retry' }
  | { kind: 'result'; aim: AimAttempt; judgement: AimJudgement }

/** What the card says between a missed first shot and the second one. */
export const RETRY_TEXT = 'Missed! One more shot: easier, but weaker.'

/** Where the game goes after a shot: a missed first shot gets a second try; anything else is the result. */
export const afterShot = (second: boolean, aim: AimAttempt, judgement: AimJudgement): AimPhase => {
  if (judgement.missed && !second) return { kind: 'retry' }
  return { kind: 'result', aim, judgement }
}

/** How the shot went, once it's fired or the time ran out (null while still aiming). */
export const aimJudgementOf = (phase: AimPhase): AimJudgement | null => {
  return phase.kind === 'result' ? phase.judgement : null
}

/** The aim to send, once it's fired or the time ran out (null while still aiming). */
export const aimAttemptOf = (phase: AimPhase): AimAttempt | null => {
  return phase.kind === 'result' ? phase.aim : null
}

/** The card's title, like "Robin takes aim at Skeleton". */
export const aimTitle = (shooter: BattleUnit, target: BattleUnit): string => {
  return `${shooter.name} takes aim at ${target.name}`
}

/** How far off a shot that was never fired counts as: well off the target, and a plain number so it can be saved and sent. */
const NOT_FIRED_OFF_CENTRE = 99

/** True for a move that goes through the aiming game first: a normal attack with a weapon that reaches further than 1, or the default captain's pistol. */
export const needsAimingGame = (unit: BattleUnit, move: 'attack' | 'pistol' | 'dash' | SpellId): boolean => {
  return move === 'pistol' || (move === 'attack' && needsAim(unit))
}

/**
 * The aim when the player fired with the crosshair at `point` (measured from the target where it was).
 * `second` marks the second shot, `hitTree` a shot into the tree in front of the target.
 */
export const firedAt = (point: AimPoint, second = false, hitTree = false): AimAttempt => {
  return withMarks({ offCentre: offCentre(point) }, second, hitTree)
}

/** The aim when time ran out before the player fired: a miss. */
export const notFired = (second = false): AimAttempt => {
  return withMarks({ offCentre: NOT_FIRED_OFF_CENTRE }, second, false)
}

/** The aim with its marks added only when they're true, so a plain shot stays { offCentre }. */
const withMarks = (aim: AimAttempt, second: boolean, hitTree: boolean): AimAttempt => {
  return { ...aim, ...(second ? { second: true } : {}), ...(hitTree ? { hitTree: true } : {}) }
}

/** The command that fires the pending shot, with how the aiming game went (the quest and player are filled in when it's sent). */
export const shotActionFor = (shot: PendingShot, aim: AimAttempt): Record<string, unknown> => {
  return { type: shot.pistol ? 'shootPistol' : 'attackUnit', unit: shot.unit, target: shot.target, aim }
}

/** What the card says over the target once the shot is fired. */
export const aimResultText = (judgement: AimJudgement): string => {
  if (judgement.tree) return 'Hit the tree!'
  if (judgement.missed) return 'Missed!'
  return judgement.power > 1 ? 'Bullseye!' : 'On target!'
}
