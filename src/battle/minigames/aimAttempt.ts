/**
 * Judging a shot: how well the player aimed in the aiming game (a crosshair
 * drifting over the target; they fire with Space, a click or a tap), turned
 * into a hit, a bullseye, or a miss. The game and its numbers are in
 * src/config/aimingGame.ts.
 *
 * Only an adventurer's ranged attack (a weapon that reaches further than 1
 * step) goes through the aiming game; a melee swing has the strike game
 * instead (see strikeAttempt.ts), and every enemy attack hits as it always has.
 *
 * The screen runs the game and measures it; the rules only get the plain
 * number (an AimAttempt) with the attack command. Since a command can come
 * from anywhere, the number is checked here: anything that makes no sense
 * counts as a miss. No aim at all (old callers) is a plain shot at 1x, as
 * before the aiming game.
 * (A hit still rolls for a dodge as usual; the power goes on the damage in strike.ts.)
 */
import { BULLSEYE_POWER, BULLSEYE_RADIUS, HIT_RADIUS, SECOND_SHOT_HIT_SCALE, SECOND_SHOT_POWER } from '../../config/aimingGame'
import type { BattleUnit } from '../units'
import { hasTwinPistols } from '../../uniqueHeroes/combat/uniqueHeroUnit'

/** What the screen measured when the player fired. */
export interface AimAttempt {
  /**
   * How far the crosshair was from the middle of the target when fired, in
   * target sizes (1 is the width of the target's picture; 0 is dead centre).
   * Not fired in time counts as far off (the screen sends a big number).
   */
  offCentre: number
  /** True for the second shot, after the first one missed: easier to hit but weaker (see src/config/aimingGame.ts). */
  second?: boolean
  /** True when the shot hit the tree a target in a forest stands behind: it's blocked, whatever else. */
  hitTree?: boolean
}

/** How a shot went: missed (no damage, but the shot was fired), or how strong it is (its damage is multiplied by `power`). */
export interface AimJudgement {
  missed: boolean
  power: number
  /** True when the miss was a tree in the way (a target in a forest). */
  tree?: boolean
}

/** A shot with no aiming game: it goes ahead as before, at 1x. */
const PLAIN_SHOT: AimJudgement = { missed: false, power: 1 }
const MISSED: AimJudgement = { missed: true, power: 0 }
const BULLSEYE: AimJudgement = { missed: false, power: BULLSEYE_POWER }
const BLOCKED_BY_TREE: AimJudgement = { missed: true, power: 0, tree: true }
const SECOND_SHOT_HIT: AimJudgement = { missed: false, power: SECOND_SHOT_POWER }

/** True if the unit's normal attack goes through the aiming game: an adventurer whose attack reaches further than 1 step, or Noelani with her twin pistols. */
export const needsAim = (unit: BattleUnit): boolean => {
  return unit.side === 'party' && (unit.attackRange > 1 || hasTwinPistols(unit))
}

/** How the unit's shot went, from what the screen sent (`aim`, checked here). A melee attack is always a plain hit. */
export const judgeAim = (unit: BattleUnit, aim: unknown): AimJudgement => {
  if (!needsAim(unit) || !aim || typeof aim !== 'object') return PLAIN_SHOT
  const attempt = aim as Partial<AimAttempt>
  const offCentre = readOffCentre(attempt)
  if (attempt.hitTree === true) return BLOCKED_BY_TREE
  if (attempt.second === true) return judgeSecondShot(offCentre)
  if (offCentre > HIT_RADIUS) return MISSED
  return offCentre <= BULLSEYE_RADIUS ? BULLSEYE : PLAIN_SHOT
}

/** The second shot: a wider ring counts as a hit, but it's weaker and has no bullseye. */
const judgeSecondShot = (offCentre: number): AimJudgement => {
  return offCentre <= HIT_RADIUS * SECOND_SHOT_HIT_SCALE ? SECOND_SHOT_HIT : MISSED
}

/** The aim's distance, made safe: anything that isn't a real distance (missing, not a number, below 0) counts as forever off. */
const readOffCentre = (aim: Partial<AimAttempt>): number => {
  const value = aim.offCentre
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : Infinity
}
