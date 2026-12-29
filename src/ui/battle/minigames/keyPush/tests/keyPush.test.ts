import { describe, expect, it } from 'vitest'
import { keyPushMultiplier } from '../keyPushMultiplier'
import { testUnit } from '../../../tests/fixtures'
import { NO_PLANE_PUSH, NO_PUSH, pulledPlane, pullsOf, pushedAxis, pushedPlane, withPush, type KeyPushTuning } from '../keyPush'

/** Round numbers so the tests are easy to follow: top speed accel / drag = 2. */
const TUNING: KeyPushTuning = { accel: 12, drag: 6, fadeBack: 2, maxOffset: 1.2 }

/** The same, but the keys ease in over 0.1 s and out over 0.2 s instead of switching on and off at once. */
const EASED: KeyPushTuning = { ...TUNING, easeInSeconds: 0.1, easeOutSeconds: 0.2 }

/** Holds `pull` for `ms`, fed in frames of `frameMs` (like the card's animation frames). */
const holdFor = (pull: -1 | 0 | 1, ms: number, frameMs = 16, start = NO_PUSH, tuning = TUNING) => {
  let push = start
  for (let done = 0; done < ms; done += frameMs) push = pushedAxis(push, pull, Math.min(frameMs, ms - done), tuning)
  return push
}

/** The same with the eased tuning. */
const holdEased = (pull: -1 | 0 | 1, ms: number, start = NO_PUSH) => {
  return holdFor(pull, ms, 10, start, EASED)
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

  it('switches the keys fully on at once when no ease is set', () => {
    expect(holdFor(1, 16).input).toBe(1)
    expect(holdFor(0, 16, 16, holdFor(1, 100)).input).toBe(0)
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

  it('pushes harder with a bigger multiplier', () => {
    const plain = pushedAxis(NO_PUSH, 1, 200, TUNING)
    const doubled = pushedAxis(NO_PUSH, 1, 200, TUNING, 2)
    expect(doubled.velocity).toBeCloseTo(plain.velocity * 2)
  })

  it('does nothing over no time', () => {
    const held = holdFor(1, 200)
    expect(pushedAxis(held, 1, 0, TUNING)).toEqual(held)
  })
})

describe('pushedAxis with easing: the keys fade in and out instead of switching', () => {
  it('turns the keys up a bit at a time while held: halfway after half the ease-in, fully on after it', () => {
    expect(holdEased(1, 50).input).toBeCloseTo(0.5)
    expect(holdEased(1, 100).input).toBeCloseTo(1)
    expect(holdEased(1, 300).input).toBe(1)
    expect(holdEased(-1, 50).input).toBeCloseTo(-0.5)
  })

  it('starts the push gentler than switching straight on', () => {
    expect(holdEased(1, 60).velocity).toBeLessThan(holdFor(1, 60, 10).velocity)
    expect(holdEased(1, 60).velocity).toBeGreaterThan(0)
  })

  it('reaches the same top speed after a long hold', () => {
    expect(holdEased(1, 1000).velocity).toBeCloseTo(holdFor(1, 1000, 10).velocity, 3)
  })

  it('turns the keys down a bit at a time after letting go, and keeps pushing a little meanwhile', () => {
    const held = holdEased(1, 400)
    expect(holdEased(0, 100, held).input).toBeCloseTo(0.5)
    expect(holdEased(0, 200, held).input).toBeCloseTo(0)
    // Still pushed along a little while the keys fade, so it glides further than switching straight off.
    expect(holdEased(0, 100, held).offset).toBeGreaterThan(holdFor(0, 100, 10, held).offset)
  })

  it('still fades all the way back to the aimer’s own path in the end', () => {
    const later = holdEased(0, 3000, holdEased(1, 400))
    expect(Math.abs(later.offset)).toBeLessThan(0.01)
    expect(later.input).toBe(0)
  })

  it('turns round smoothly when the other key is pressed', () => {
    const right = holdEased(1, 400)
    expect(holdEased(-1, 50, right).input).toBeCloseTo(0.5)
    expect(holdEased(-1, 200, right).input).toBeCloseTo(-1)
  })

})

// The same two promises hold whether the keys switch on at once or ease in and out.
describe.each([
  ['keys that switch on at once', TUNING],
  ['eased keys', EASED],
])('pushedAxis with %s', (_name, tuning) => {
  it('gives the same answer for the same key timeline, and nearly the same however it is split into frames', () => {
    expect(holdFor(1, 230, 10, NO_PUSH, tuning)).toEqual(holdFor(1, 230, 10, NO_PUSH, tuning))
    expect(holdFor(1, 500, 33, NO_PUSH, tuning).offset).toBeCloseTo(holdFor(1, 500, 8, NO_PUSH, tuning).offset, 2)
  })

  it('stays inside the room it is given (the bar ends), stopping there', () => {
    const room = { low: -0.3, high: 0.2 }
    let push = NO_PUSH
    for (let i = 0; i < 100; i++) push = pushedAxis(push, 1, 16, tuning, 1, room)
    expect(push.offset).toBe(0.2)
    expect(push.velocity).toBe(0)
    for (let i = 0; i < 100; i++) push = pushedAxis(push, -1, 16, tuning, 1, room)
    expect(push.offset).toBe(-0.3)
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
    const push = { x: { offset: 0.2, velocity: 1, input: 1 }, y: { offset: -0.1, velocity: 0, input: 0 } }
    const moved = withPush({ x: 0.5, y: 0.5 }, push)
    expect(moved.x).toBeCloseTo(0.7)
    expect(moved.y).toBeCloseTo(0.4)
  })
})

describe('keyPushMultiplier: how hard the keys push for this fighter', () => {
  it('is 1 for everyone for now (the Wisdom and Agility numbers are 0)', () => {
    expect(keyPushMultiplier(testUnit())).toBe(1)
    expect(keyPushMultiplier(testUnit({ resistance: 9, agility: 9 }))).toBe(1)
  })
})

// The time between two frames comes from the browser's clock, so it can be odd: nothing at all,
// a time under 0 or not a number (no change), or a huge gap after the tab sat in the background
// (it must still come back at once, settled, rather than working through every 5 ms of it).
describe('pushedAxis with odd times between frames', () => {
  it.each([0, -16, Number.NaN])('leaves the push as it was for %d ms', (ms) => {
    const moving = holdFor(1, 200)
    expect(pushedAxis(moving, 1, ms, TUNING)).toEqual(moving)
  })

  it('settles at once, and the same, for an hour or an endless time', () => {
    const settled = holdFor(1, 10_000)
    expect(pushedAxis(NO_PUSH, 1, 60 * 60 * 1000, TUNING).offset).toBeCloseTo(settled.offset)
    expect(pushedAxis(NO_PUSH, 1, Number.POSITIVE_INFINITY, TUNING).offset).toBeCloseTo(settled.offset)
  })
})
