/**
 * The great hammer's strike marker, moved by momentum (see HAMMER_MOMENTUM in
 * src/config/strikeGame.ts). Plain functions, so they can be tested without a screen.
 *
 * Instead of following waves, the marker is like a ball rolling on the bar:
 * - it has a place (-1 to 1) and a speed (bar places a second, minus is leftward);
 * - every so often it gets a new push (an acceleration) of a random size and a random
 *   direction, picked when the strike starts;
 * - each small step of time, the push changes the speed a little and the speed moves the
 *   place a little, so a fast marker takes a while to slow down and turn round;
 * - at an end of the bar it bounces back, losing some speed.
 *
 * The whole path is fixed by the pushes picked at the start, so asking "where is it at
 * time t?" always gives the same answer: it's worked out again from the start each time.
 */
import { HAMMER_MOMENTUM } from '../../../../config/strikeGame'
import { startedMs } from '../clockTime'

/** One push: from `atMs` (path time) on, the marker speeds up by `accel` places a second, every second. */
interface Push {
  atMs: number
  accel: number
}

/** A momentum marker's whole path: where it starts, and every push it will get. */
export interface MomentumPath {
  start: number
  pushes: Push[]
}

/** How far ahead the pushes are picked, in path time: far longer than any strike lasts, even at the slowest fight speed. */
const PATH_LENGTH_MS = 60_000

/** How far from the middle the marker can start (0.5 = anywhere in the middle half of the bar). */
const START_SPREAD = 0.5

/** A new momentum path, from a source of random numbers from 0 to 1 (the card uses Math.random). */
export const randomMomentumPath = (random: () => number): MomentumPath => {
  const start = (random() * 2 - 1) * START_SPREAD
  const pushes: Push[] = []
  for (let atMs = 0; atMs < PATH_LENGTH_MS; atMs += pushGap(random)) pushes.push({ atMs, accel: randomPush(random) })
  return { start, pushes }
}

/** How long until the next push: a random time between the config's shortest and longest. */
const pushGap = (random: () => number): number => {
  const { pushEveryMinMs, pushEveryMaxMs } = HAMMER_MOMENTUM
  return pushEveryMinMs + random() * (pushEveryMaxMs - pushEveryMinMs)
}

/** A push of random strength (between the config's weakest and strongest) in a random direction. */
const randomPush = (random: () => number): number => {
  const { accelMin, accelMax } = HAMMER_MOMENTUM
  const strength = accelMin + random() * (accelMax - accelMin)
  return random() < 0.5 ? -strength : strength
}

/** The marker's place and speed at one moment. */
interface Motion {
  place: number
  speed: number
}

/**
 * Where the marker is `pathMs` into its path (path time: already sped up or slowed down by the caller), from -1 to 1.
 * The movement is worked out on a fixed grid of small steps from the start, and a moment between two steps
 * is taken partway along the line between them, so every moment agrees with every other.
 */
export const momentumAt = (path: MomentumPath, pathMs: number): number => {
  const step = HAMMER_MOMENTUM.stepMs
  // A time under 0 (or not a number) is the start (see clockTime.ts): Math.floor(NaN) would be NaN steps.
  const ms = startedMs(pathMs)
  const stepsDone = Math.floor(ms / step)
  const before = placesAfter(path, stepsDone + 1)
  const share = ms / step - stepsDone
  return before[0] + (before[1] - before[0]) * share
}

/** The marker's place after `count - 1` and after `count` steps, worked out step by step from the start. */
const placesAfter = (path: MomentumPath, count: number): [number, number] => {
  let motion: Motion = { place: path.start, speed: 0 }
  let previous = motion.place
  let pushIndex = 0
  for (let index = 0; index < count; index++) {
    const now = index * HAMMER_MOMENTUM.stepMs
    // Move on to the newest push that has started by now.
    while (pushIndex + 1 < path.pushes.length && path.pushes[pushIndex + 1].atMs <= now) pushIndex++
    previous = motion.place
    motion = stepped(motion, path.pushes[pushIndex]?.accel ?? 0, HAMMER_MOMENTUM.stepMs / 1000)
  }
  return [previous, motion.place]
}

/** One small step of `seconds`: the push changes the speed (never past the top speed), then the speed moves the place. */
const stepped = (motion: Motion, accel: number, seconds: number): Motion => {
  const speed = clamp(motion.speed + accel * seconds, -HAMMER_MOMENTUM.maxSpeed, HAMMER_MOMENTUM.maxSpeed)
  return bounced({ place: motion.place + speed * seconds, speed })
}

/** At an end of the bar, the marker stays on the bar and bounces back with some of its speed. */
const bounced = (motion: Motion): Motion => {
  if (Math.abs(motion.place) <= 1) return motion
  return { place: Math.sign(motion.place), speed: -motion.speed * HAMMER_MOMENTUM.edgeBounce }
}

const clamp = (value: number, low: number, high: number): number => {
  return Math.min(high, Math.max(low, value))
}
