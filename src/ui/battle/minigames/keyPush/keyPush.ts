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
 * The keys don't switch fully on and off at once: each axis keeps an "input" between -1 and 1
 * that eases toward the way the keys pull (over easeInSeconds while a key is held, and back to 0
 * over easeOutSeconds after it's let go). The acceleration is that input times accel, so a tap
 * gives a gentle nudge and a hold builds up smoothly (n: "make the arrow key inputs a little smoother").
 *
 * This is worked out in small steps of time, the same way every time, so the same keys
 * held for the same frames always give the same push. The numbers are in the config:
 * AIM_KEY_PUSH (src/config/aimingGame.ts) and STRIKE_KEY_PUSH (src/config/strikeGame.ts).
 */
import type { Direction } from '../../../shared/keyboard/keys'
import type { AimPoint } from '../aim/aimWaves'

/** How a push behaves: see AIM_KEY_PUSH in src/config/aimingGame.ts for what each number means. */
export interface KeyPushTuning {
  accel: number
  drag: number
  fadeBack: number
  maxOffset: number
  /** How long a held key takes to go from off to fully on, in seconds. Left out (or 0) = at once. */
  easeInSeconds?: number
  /** How long a let-go key takes to go from fully on to off, in seconds. Left out (or 0) = at once. */
  easeOutSeconds?: number
}

/**
 * One axis of the push: how far it has moved the aimer, how fast that's changing (a second), and
 * how hard the keys are pushing right now (input: -1 to 1, easing toward the held keys' pull).
 */
export interface AxisPush {
  offset: number
  velocity: number
  input: number
}

/** No push at all (before any key is pressed). */
export const NO_PUSH: AxisPush = { offset: 0, velocity: 0, input: 0 }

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
 * The most time one call works through, in ms. Long before this the push has settled (at its top
 * speed or back at rest), so more steps would change nothing; without a cap, a huge gap (a tab
 * left in the background) would take hundreds of thousands of steps, and an endless one never end.
 */
const MOST_MS_AT_ONCE = 10_000

/**
 * The push after `ms` more milliseconds with the keys pulling `pull`. `multiplier` scales how hard
 * the keys push (see keyPushMultiplier.ts). `room` keeps the offset inside some limits (it stops
 * there); left out, it's maxOffset either way.
 */
export const pushedAxis = (push: AxisPush, pull: Pull, ms: number, tuning: KeyPushTuning, multiplier = 1, room?: Room): AxisPush => {
  const limits = room ?? { low: -tuning.maxOffset, high: tuning.maxOffset }
  let next = push
  // Whole small steps first, then whatever bit is left over.
  for (let left = Math.min(ms, MOST_MS_AT_ONCE); left > 0; left -= STEP_MS) next = stepped(next, pull, Math.min(STEP_MS, left) / 1000, tuning, multiplier, limits)
  return next
}

/**
 * One small step of `seconds`. First the keys' input eases a little toward the pull. Then the
 * input speeds the push up, drag slows it down, and the speed moves the offset. The offset also
 * slides back toward 0, more the further the keys have faded (fully once they're off, not at all
 * while fully on), so the aimer drifts back onto its own path as the keys let go.
 */
const stepped = (push: AxisPush, pull: Pull, seconds: number, tuning: KeyPushTuning, multiplier: number, limits: Room): AxisPush => {
  const input = easedInput(push.input, pull, seconds, tuning)
  const accel = input * tuning.accel * multiplier - tuning.drag * push.velocity
  const velocity = push.velocity + accel * seconds
  const moved = push.offset + velocity * seconds
  const offset = moved - moved * tuning.fadeBack * (1 - Math.abs(input)) * seconds
  return keptInside({ offset, velocity, input }, limits)
}

/**
 * The keys' input after `seconds` more, moved toward the pull at a steady rate: the whole way
 * (0 to 1) takes easeInSeconds while a key is held, or easeOutSeconds once none is.
 */
const easedInput = (input: number, pull: Pull, seconds: number, tuning: KeyPushTuning): number => {
  const easeSeconds = pull === 0 ? tuning.easeOutSeconds : tuning.easeInSeconds
  if (!easeSeconds) return pull
  return movedToward(input, pull, seconds / easeSeconds)
}

/** `value` moved toward `target` by at most `most`, never past it. */
const movedToward = (value: number, target: number, most: number): number => {
  if (value < target) return Math.min(target, value + most)
  return Math.max(target, value - most)
}

/** An offset past its limits is put back on the limit, and its speed stops (it hit the end). The keys' input carries on. */
const keptInside = (push: AxisPush, limits: Room): AxisPush => {
  if (push.offset > limits.high) return { ...push, offset: limits.high, velocity: 0 }
  if (push.offset < limits.low) return { ...push, offset: limits.low, velocity: 0 }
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
export const pullsOf = (held: ReadonlySet<Direction>): { x: Pull; y: Pull } => {
  return { x: pullBetween(held.has('left'), held.has('right')), y: pullBetween(held.has('up'), held.has('down')) }
}

/** -1 for only the first way, 1 for only the second, 0 for neither or both. */
const pullBetween = (minus: boolean, plus: boolean): Pull => {
  if (minus === plus) return 0
  return minus ? -1 : 1
}

/** The push on both axes after `ms` more milliseconds, each axis pulled its own way. */
export const pushedPlane = (push: PlanePush, pulls: { x: Pull; y: Pull }, ms: number, tuning: KeyPushTuning, multiplier = 1): PlanePush => {
  return { x: pushedAxis(push.x, pulls.x, ms, tuning, multiplier), y: pushedAxis(push.y, pulls.y, ms, tuning, multiplier) }
}

/** The same, straight from the keys being held. */
export const pulledPlane = (push: PlanePush, held: ReadonlySet<Direction>, ms: number, tuning: KeyPushTuning, multiplier = 1): PlanePush => {
  return pushedPlane(push, pullsOf(held), ms, tuning, multiplier)
}

/** A place with the push added on top: where the aimer is drawn, and where a shot is judged from. */
export const withPush = (point: AimPoint, push: PlanePush): AimPoint => {
  return { x: point.x + push.x.offset, y: point.y + push.y.offset }
}
