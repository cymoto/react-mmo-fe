/**
 * Whether a shot in the aiming game (AimCard.tsx) lands: how far from the middle
 * of the target the crosshair is, the hit ring for this shot, the tree standing in
 * front of a target in a forest, and the time limit. Places are measured as in
 * crosshair.ts: in "target sizes" from the middle of the target's picture.
 * (The rules judge the shot the same way, see battle/minigames/aimAttempt.ts.)
 */
import { HIT_RADIUS, SECOND_SHOT_HIT_SCALE } from '../../../../config/aimingGame'
import type { AimPoint } from './aimWaves'

/** How far a ring a shot has to land in counts as a hit: wider on the second shot (see src/config/aimingGame.ts). */
export const hitRadius = (second: boolean): number => {
  return second ? HIT_RADIUS * SECOND_SHOT_HIT_SCALE : HIT_RADIUS
}

/** The crosshair's place measured from the target where it is now (the shot is judged from the target, wherever it moved to). */
export const relativeTo = (point: AimPoint, targetOffset: AimPoint): AimPoint => {
  return { x: point.x - targetOffset.x, y: point.y - targetOffset.y }
}

/** How far the point is from the middle of the target, in target sizes (straight-line distance). */
export const offCentre = (point: AimPoint): number => {
  // Math.hypot is the length of the straight line: the square root of x squared plus y squared.
  return Math.hypot(point.x, point.y)
}

/** True if a shot fired now would hit: the crosshair is within HIT_RADIUS of the middle. (The rules check the same, see battle/aimAttempt.ts.) */
export const isOverTarget = (point: AimPoint): boolean => {
  return offCentre(point) <= HIT_RADIUS
}

/** The same, for this shot: the first shot's ring, or the second shot's wider one. */
export const isInHitRing = (point: AimPoint, second: boolean): boolean => {
  return offCentre(point) <= hitRadius(second)
}

/** True once the time to fire has run out. */
export const aimTimeUp = (elapsedMs: number, limitMs: number): boolean => {
  return elapsedMs >= limitMs
}

// ---------------------------------------------------------------------------
// The tree in front of a target in a forest
// ---------------------------------------------------------------------------


/** Which side of the target the tree stands on, or null when there's no tree. */
export type TreeSide = 'left' | 'right' | null

/** The quarter of the target's width the tree covers, from its edge in: -0.5 to -0.25 on the left, 0.25 to 0.5 on the right. */
export const treeBand = (side: 'left' | 'right'): { from: number; to: number } => {
  return side === 'left' ? { from: -0.5, to: -0.25 } : { from: 0.25, to: 0.5 }
}

/** True if a shot at `point` (measured from the target's spot, where the tree stands) hits the tree. */
export const hitsTree = (point: AimPoint, side: TreeSide): boolean => {
  if (!side) return false
  const band = treeBand(side)
  return point.x >= band.from && point.x <= band.to
}
