/**
 * useKeyPush: the keys' push on an aimer (see keyPush.ts), moved on each time the card's
 * frame clock ticks. The card passes how long its game has been running (`elapsedMs`, from
 * useFrameClock) and a `step` function that moves the push on by some milliseconds with
 * whatever keys are held right now.
 *
 * - The clock moved on: the push is stepped on by the time since the last frame.
 * - The clock stayed put (the shot was fired, or React drew the card twice for the same frame):
 *   nothing changes, so the aimer stays exactly where it was fired.
 * - The clock went back (a fresh clock for the second shot): the push starts again from nothing.
 */
import { useRef } from 'react'
import { NO_PLANE_PUSH, type PlanePush } from './keyPush'

export const useKeyPush = (elapsedMs: number, step: (push: PlanePush, ms: number) => PlanePush): PlanePush => {
  // A ref holds the push and the clock time it was worked out for, between draws, without causing a redraw.
  const latest = useRef({ push: NO_PLANE_PUSH, atMs: 0 })
  const { push, atMs } = latest.current
  if (elapsedMs < atMs) latest.current = { push: NO_PLANE_PUSH, atMs: elapsedMs }
  else if (elapsedMs > atMs) latest.current = { push: step(push, elapsedMs - atMs), atMs: elapsedMs }
  return latest.current.push
}
