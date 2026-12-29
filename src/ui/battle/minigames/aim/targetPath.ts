/**
 * The moving target of the aiming game (see AimCard.tsx): the target's
 * picture wanders about while it's aimed at, and the shot is judged from where
 * it is at the moment of firing. Plain functions, so they can be tested
 * without a screen.
 *
 * The target's Agility decides how it moves (the numbers are TARGET_* in
 * src/config/aimingGame.ts):
 * - how far it goes from its spot (its reach),
 * - how fast its waves swing (its speed),
 * - how jerky it is: a quick darting wave takes over part of its path,
 * - how unpredictable it is: each wave's speed is nudged at random (jitter).
 * At 0 Agility it only breathes on the spot; a nimble target darts about.
 */
import type { BattleUnit } from '../../../../battle/units'
import {
  TARGET_DART_MAX,
  TARGET_DART_PER_AGILITY,
  TARGET_DART_PER_SECOND,
  TARGET_JITTER_MAX,
  TARGET_JITTER_PER_AGILITY,
  TARGET_REACH_BASE,
  TARGET_REACH_MAX,
  TARGET_REACH_PER_AGILITY,
  TARGET_SPEED_MAX,
  TARGET_SPEED_PER_AGILITY,
  TARGET_UP_DOWN,
  TARGET_WAVES,
} from '../../../../config/aimingGame'
import { jitteredWave, waveSum, type AimPoint, type Wave } from './aimWaves'
import { startedMs } from '../clockTime'

/** The target's whole path for one shot: the waves for each axis, and how far it can go from its spot. */
export interface TargetPath {
  x: Wave[]
  y: Wave[]
  /** How far it can go side to side (in target sizes); up and down it goes TARGET_UP_DOWN of that. */
  reach: number
}

/** The target's Agility, never below 0. */
const agilityOf = (target: BattleUnit): number => {
  return Math.max(0, target.agility)
}

/** How far the target moves from its spot: a little breath at 0 Agility, more per point, up to TARGET_REACH_MAX. */
export const targetReach = (target: BattleUnit): number => {
  return Math.min(TARGET_REACH_MAX, TARGET_REACH_BASE + agilityOf(target) * TARGET_REACH_PER_AGILITY)
}

/** How many times faster than a calm target its slow waves swing: 1 at 0 Agility, up to TARGET_SPEED_MAX. */
export const targetSpeed = (target: BattleUnit): number => {
  return Math.min(TARGET_SPEED_MAX, 1 + agilityOf(target) * TARGET_SPEED_PER_AGILITY)
}

/** How much of the target's path is the quick darting wave: none at 0 Agility, up to TARGET_DART_MAX. */
export const targetDartShare = (target: BattleUnit): number => {
  return Math.min(TARGET_DART_MAX, agilityOf(target) * TARGET_DART_PER_AGILITY)
}

/** How much each wave's speed is nudged at random: none at 0 Agility, up to TARGET_JITTER_MAX. */
export const targetJitter = (target: BattleUnit): number => {
  return Math.min(TARGET_JITTER_MAX, agilityOf(target) * TARGET_JITTER_PER_AGILITY)
}

/**
 * A new path for this target for one shot, from a source of random numbers from 0 to 1
 * (the card uses Math.random, which is fine here: the path is only for show, and the rules
 * judge where the shot went).
 */
export const randomTargetPath = (random: () => number, target: BattleUnit): TargetPath => {
  return { x: targetWaves(random, target), y: targetWaves(random, target), reach: targetReach(target) }
}

/**
 * One axis's waves: the slow waves (sped up by Agility), plus a darting wave when the target has
 * any Agility. The dart's share comes out of the slow waves, so the shares still add up to 1.
 * (The dart keeps its own speed, so a very nimble target darts rather than buzzes.)
 */
const targetWaves = (random: () => number, target: BattleUnit): Wave[] => {
  const dart = targetDartShare(target)
  const speed = targetSpeed(target)
  const jitter = targetJitter(target)
  const slow = TARGET_WAVES.map(({ share, perSecond }) => jitteredWave(random, share * (1 - dart), perSecond * speed, jitter))
  return dart > 0 ? [...slow, jitteredWave(random, dart, TARGET_DART_PER_SECOND, jitter)] : slow
}

/**
 * Where the target is `elapsedMs` after the card opened, as an offset from its spot.
 * `speed` makes it move faster (above 1) or slower (below 1), like the crosshair's.
 */
export const targetAt = (path: TargetPath, elapsedMs: number, speed: number): AimPoint => {
  // A time under 0 (or not a number) from the browser's clock counts as the start (see clockTime.ts).
  const seconds = (startedMs(elapsedMs) / 1000) * speed
  return { x: path.reach * waveSum(path.x, seconds), y: path.reach * TARGET_UP_DOWN * waveSum(path.y, seconds) }
}
