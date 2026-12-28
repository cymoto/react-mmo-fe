import { describe, expect, it } from 'vitest'
import { NO_PLANE_PUSH, NO_PUSH, pulledPlane, pullsOf, pushedAxis, pushedPlane, withPush, type KeyPushTuning } from '../keyPush'

/** Round numbers so the tests are easy to follow: top speed accel / drag = 2. */
const TUNING: KeyPushTuning = { accel: 12, drag: 6, fadeBack: 2, maxOffset: 1.2 }

/** Holds `pull` for `ms`, fed in frames of `frameMs` (like the card's animation frames). */
function holdFor(pull: -1 | 0 | 1, ms: number, frameMs = 16, start = NO_PUSH) {
  let push = start
  for (let done = 0; done < ms; done += frameMs) push = pushedAxis(push, pull, Math.min(frameMs, ms - done), TUNING)
  return push
}

describe('pushedAxis: one axis of the key push', () => {
  it('stays still with no key held and no push yet', () => {
    expect(pushedAxis(NO_PUSH, 0, 500, TUNING)).toEqual(NO_PUSH)
  })

  it('speeds up the way the key points while it is held', () => {
    const right = holdFor(1, 100)
    expect(right.velocity).toBeGreaterThan(0)
    expect(right.offset).toBeGreaterThan(0)
    const left = holdFor(-1, 100)
    expect(left.velocity).toBeCloseTo(-right.velocity)
    expect(left.offset).toBeCloseTo(-right.offset)
  })

  it('keeps speeding up the longer it is held, but never past accel / drag', () => {
    const short = holdFor(1, 100)
    const long = holdFor(1, 300)
    expect(long.velocity).toBeGreaterThan(short.velocity)
    expect(holdFor(1, 3000).velocity).toBeLessThanOrEqual(TUNING.accel / TUNING.drag + 1e-9)
  })

  it('moves the aimer about 0.7 in half a second with these numbers', () => {
    expect(holdFor(1, 500).offset).toBeCloseTo(0.68, 1)
  })

  it('never pushes further than maxOffset, and stops there', () => {
    const pushed = holdFor(1, 5000)
    expect(pushed.offset).toBe(TUNING.maxOffset)
    expect(pushed.velocity).toBe(0)
  })

  it('fades back to nothing once the key is let go, so the aimer returns to its own path', () => {
    const held = holdFor(1, 400)
    const justAfter = holdFor(0, 100, 16, held)
    expect(justAfter.offset).toBeGreaterThan(0)
    const later = holdFor(0, 3000, 16, held)
    expect(Math.abs(later.offset)).toBeLessThan(0.01)
    expect(Math.abs(later.velocity)).toBeLessThan(0.01)
  })

  it('glides on a little after the key is let go (it has speed), then comes back', () => {
    const held = holdFor(1, 400)
    expect(holdFor(0, 50, 16, held).offset).toBeGreaterThan(held.offset)
  })

  it('gives the same answer for the same key timeline, and nearly the same however it is split into frames', () => {
    expect(holdFor(1, 500, 16)).toEqual(holdFor(1, 500, 16))
    expect(holdFor(1, 500, 33).offset).toBeCloseTo(holdFor(1, 500, 8).offset, 2)
  })

  it('pushes harder with a bigger multiplier', () => {
    const plain = pushedAxis(NO_PUSH, 1, 200, TUNING)
    const doubled = pushedAxis(NO_PUSH, 1, 200, TUNING, 2)
    expect(doubled.velocity).toBeCloseTo(plain.velocity * 2)
  })

  it('stays inside the room it is given (the bar ends), stopping there', () => {
    const room = { low: -0.3, high: 0.2 }
    let push = NO_PUSH
    for (let i = 0; i < 100; i++) push = pushedAxis(push, 1, 16, TUNING, 1, room)
    expect(push.offset).toBe(0.2)
    expect(push.velocity).toBe(0)
    for (let i = 0; i < 100; i++) push = pushedAxis(push, -1, 16, TUNING, 1, room)
    expect(push.offset).toBe(-0.3)
  })

  it('does nothing over no time', () => {
    const held = holdFor(1, 200)
    expect(pushedAxis(held, 1, 0, TUNING)).toEqual(held)
  })
})

describe('pullsOf: which way the held keys pull', () => {
  it('pulls nowhere with no keys held', () => {
    expect(pullsOf(new Set())).toEqual({ x: 0, y: 0 })
  })

  it('pulls right and up (y counts down the screen, so up is -1)', () => {
    expect(pullsOf(new Set(['right', 'up']))).toEqual({ x: 1, y: -1 })
    expect(pullsOf(new Set(['left', 'down']))).toEqual({ x: -1, y: 1 })
  })

  it('cancels out when both ways on one axis are held', () => {
    expect(pullsOf(new Set(['left', 'right']))).toEqual({ x: 0, y: 0 })
  })
})

describe('pushedPlane and withPush: both axes at once', () => {
  it('pushes each axis by its own pull', () => {
    const push = pushedPlane(NO_PLANE_PUSH, { x: 1, y: 0 }, 200, TUNING)
    expect(push.x.offset).toBeGreaterThan(0)
    expect(push.y).toEqual(NO_PUSH)
  })

  it('pulledPlane reads the held keys straight in', () => {
    expect(pulledPlane(NO_PLANE_PUSH, new Set(['up']), 200, TUNING)).toEqual(pushedPlane(NO_PLANE_PUSH, { x: 0, y: -1 }, 200, TUNING))
  })

  it('adds the push on top of the aimer’s own place', () => {
    const push = { x: { offset: 0.2, velocity: 1 }, y: { offset: -0.1, velocity: 0 } }
    const moved = withPush({ x: 0.5, y: 0.5 }, push)
    expect(moved.x).toBeCloseTo(0.7)
    expect(moved.y).toBeCloseTo(0.4)
  })
})
