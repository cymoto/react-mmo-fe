/**
 * The circle-timer half of the casting game (see CastCard.tsx): a hand sweeps
 * round a circle, and the player stops it on the marked zone. These plain
 * functions say where the hand is, how far it stopped from the zone's middle,
 * and when it has gone round too many times.
 *
 * Places on the circle are "turns": a share of the way round, 0 at the top,
 * going clockwise (0.25 is the right side, 0.5 the bottom).
 */
import { TIMER_TURNS } from '../../../../config/castingGame'
import { startedMs } from '../clockTime'

/** Where the hand is after `elapsedMs`, when one trip round takes `turnMs`. */
export const handTurn = (elapsedMs: number, turnMs: number): number => {
  // % 1 keeps only the part after the point, so 1.5 turns is the same place as 0.5.
  // (A time under 0 would give a minus turn, and NaN no turn at all: both count as the start, see clockTime.ts.)
  return (startedMs(elapsedMs) / turnMs) % 1
}

/** How far the hand is from the zone's middle, the short way round: 0 (dead on) to 0.5 (the far side). */
export const missFrom = (hand: number, zone: number): number => {
  const apart = Math.abs(hand - zone) % 1
  return Math.min(apart, 1 - apart)
}

/** True once the hand has gone round TIMER_TURNS times without being stopped. */
export const timerRanOut = (elapsedMs: number, turnMs: number): boolean => {
  return elapsedMs >= TIMER_TURNS * turnMs
}

/**
 * Where to put the zone's middle, from a random number from 0 to 1 (the card rolls one
 * with Math.random, which is fine here: where the zone is doesn't change the score).
 * It's kept between 0.3 and 0.8 of the way round, so the hand has a run-up to it.
 */
export const zoneTurnFrom = (random: number): number => {
  return 0.3 + random * 0.5
}

/** The point at `turn` on a circle of `radius` around 0,0 (screen y goes down, so the top is -radius). */
export const pointOnCircle = (turn: number, radius: number): { x: number; y: number } => {
  // A whole turn is 2 x pi in radians; sin and cos turn that angle into a point.
  const angle = turn * 2 * Math.PI
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) }
}

/**
 * An SVG path for the arc of the circle from turn `from` to turn `to`, clockwise. In the
 * path's words: "M" moves to the start, and "A" draws an arc to the end; its flags say
 * whether it's the bigger part of the circle (1) or the smaller (0), and that it goes clockwise (1).
 */
export const arcPath = (from: number, to: number, radius: number): string => {
  const start = pointOnCircle(from, radius)
  const end = pointOnCircle(to, radius)
  const bigArc = to - from > 0.5 ? 1 : 0
  return `M ${tidy(start.x)} ${tidy(start.y)} A ${radius} ${radius} 0 ${bigArc} 1 ${tidy(end.x)} ${tidy(end.y)}`
}

/** A number rounded to 2 places, without "-0" (sin and cos give tiny leftovers like 6e-16 for 0). */
const tidy = (value: number): number => {
  const rounded = Math.round(value * 100) / 100
  return rounded === 0 ? 0 : rounded
}
