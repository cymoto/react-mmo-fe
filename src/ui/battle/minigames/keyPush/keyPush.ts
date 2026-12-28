/**
 * The key push: steering an aimer (the aiming game's crosshair, the strike game's
 * marker) with the keys. Plain functions, so they can be tested without a screen.
 *
 * The aimer still moves on its own (its drift, its waves, the great hammer's momentum).
 * The keys never move it directly; they add an extra "push" on top of that path:
 * - the push has an offset (how far it has moved the aimer from its own path) and a
 *   velocity (how fast that offset is changing);
 * - while a key is held, the velocity speeds up that way (an acceleration);
 * - the velocity always dies away a little (drag), so it has a top speed and doesn't glide forever;
 * - once the key is let go, the offset also slides back toward 0 (fadeBack), so the
 *   aimer goes back to moving the way it did on its own.
 *
 * This is worked out in small steps of time, the same way every time, so the same keys
 * held for the same frames always give the same push. The numbers are in the config:
 * AIM_KEY_PUSH (src/config/aimingGame.ts) and STRIKE_KEY_PUSH (src/config/strikeGame.ts).
 */
import type { Direction } from '../../keyboard/keys'
import type { AimPoint } from '../aim/aimWaves'

/** How a push behaves: see AIM_KEY_PUSH in src/config/aimingGame.ts for what each number means. */
export interface KeyPushTuning {
  accel: number
  drag: number
  fadeBack: number
  maxOffset: number
}

/** One axis of the push: how far it has moved the aimer, and how fast that's changing (a second). */
export interface AxisPush {
  offset: number
  velocity: number
}

/** No push at all (before any key is pressed). */
export const NO_PUSH: AxisPush = { offset: 0, velocity: 0 }

/** Which way the keys pull on one axis: -1 (left or up), 0 (neither, or both at once) or 1 (right or down). */
export type Pull = -1 | 0 | 1

/** Where the push may take the offset on one axis (the strike bar's ends, for example). */
export interface Room {
  low: number
  high: number
}

/** The longest small step the push is worked out in, in ms. Small enough to be smooth at any frame rate. */
const STEP_MS = 5

/**
 * The push after `ms` more milliseconds with the keys pulling `pull`. `multiplier` scales how hard
 * the keys push (see keyPushMultiplier.ts). `room` keeps the offset inside some limits (it stops
 * there); left out, it's maxOffset either way.
 */
export function pushedAxis(push: AxisPush, pull: Pull, ms: number, tuning: KeyPushTuning, multiplier = 1, room?: Room): AxisPush {
  const limits = room ?? { low: -tuning.maxOffset, high: tuning.maxOffset }
  let next = push
  // Whole small steps first, then whatever bit is left over.
  for (let left = ms; left > 0; left -= STEP_MS) next = stepped(next, pull, Math.min(STEP_MS, left) / 1000, tuning, multiplier, limits)
  return next
}

/**
 * One small step of `seconds`. The key (if any) speeds the push up, drag slows it down, then the
 * speed moves the offset. With no key held the offset also slides back toward 0.
 */
function stepped(push: AxisPush, pull: Pull, seconds: number, tuning: KeyPushTuning, multiplier: number, limits: Room): AxisPush {
  const accel = pull * tuning.accel * multiplier - tuning.drag * push.velocity
  const velocity = push.velocity + accel * seconds
  const moved = push.offset + velocity * seconds
  const offset = pull === 0 ? moved - moved * tuning.fadeBack * seconds : moved
  return keptInside({ offset, velocity }, limits)
}

/** An offset past its limits is put back on the limit, and its speed stops (it hit the end). */
function keptInside(push: AxisPush, limits: Room): AxisPush {
  if (push.offset > limits.high) return { offset: limits.high, velocity: 0 }
  if (push.offset < limits.low) return { offset: limits.low, velocity: 0 }
  return push
}

// ---------------------------------------------------------------------------
// Both axes at once (the crosshair moves up, down, left and right)
// ---------------------------------------------------------------------------

/** The push on both axes. */
export interface PlanePush {
  x: AxisPush
  y: AxisPush
}

/** No push on either axis. */
export const NO_PLANE_PUSH: PlanePush = { x: NO_PUSH, y: NO_PUSH }

/** Which way the held keys pull on each axis. y counts down the screen, so "up" is -1. Opposite keys cancel out. */
export function pullsOf(held: ReadonlySet<Direction>): { x: Pull; y: Pull } {
  return { x: pullBetween(held.has('left'), held.has('right')), y: pullBetween(held.has('up'), held.has('down')) }
}

/** -1 for only the first way, 1 for only the second, 0 for neither or both. */
function pullBetween(minus: boolean, plus: boolean): Pull {
  if (minus === plus) return 0
  return minus ? -1 : 1
}

/** The push on both axes after `ms` more milliseconds, each axis pulled its own way. */
export function pushedPlane(push: PlanePush, pulls: { x: Pull; y: Pull }, ms: number, tuning: KeyPushTuning, multiplier = 1): PlanePush {
  return { x: pushedAxis(push.x, pulls.x, ms, tuning, multiplier), y: pushedAxis(push.y, pulls.y, ms, tuning, multiplier) }
}

/** The same, straight from the keys being held. */
export function pulledPlane(push: PlanePush, held: ReadonlySet<Direction>, ms: number, tuning: KeyPushTuning, multiplier = 1): PlanePush {
  return pushedPlane(push, pullsOf(held), ms, tuning, multiplier)
}

/** A place with the push added on top: where the aimer is drawn, and where a shot is judged from. */
export function withPush(point: AimPoint, push: PlanePush): AimPoint {
  return { x: point.x + push.x.offset, y: point.y + push.y.offset }
}
