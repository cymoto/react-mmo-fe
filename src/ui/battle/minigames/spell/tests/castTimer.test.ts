import { describe, expect, it } from 'vitest'
import { TIMER_TURNS } from '../../../../../config/castingGame'
import { arcPath, handTurn, missFrom, pointOnCircle, timerRanOut, zoneTurnFrom } from '../castTimer'

describe('handTurn', () => {
  it('goes once round the circle in turnMs, then starts again', () => {
    expect(handTurn(0, 1000)).toBe(0)
    expect(handTurn(250, 1000)).toBe(0.25)
    expect(handTurn(1500, 1000)).toBe(0.5)
  })
})

describe('missFrom', () => {
  it('is the shortest way round between the hand and the middle of the zone', () => {
    expect(missFrom(0.5, 0.5)).toBe(0)
    expect(missFrom(0.45, 0.5)).toBeCloseTo(0.05)
    expect(missFrom(0.95, 0.05)).toBeCloseTo(0.1)
    expect(missFrom(0, 0.5)).toBe(0.5)
  })
})

describe('timerRanOut', () => {
  it('runs out once the hand has gone round TIMER_TURNS times', () => {
    expect(timerRanOut(TIMER_TURNS * 1000 - 1, 1000)).toBe(false)
    expect(timerRanOut(TIMER_TURNS * 1000, 1000)).toBe(true)
  })
})

describe('zoneTurnFrom', () => {
  it('keeps the zone well away from where the hand starts, so there’s time to see it coming', () => {
    expect(zoneTurnFrom(0)).toBeGreaterThanOrEqual(0.3)
    expect(zoneTurnFrom(0.999)).toBeLessThanOrEqual(0.8)
  })
})

describe('pointOnCircle', () => {
  it('starts at the top and goes clockwise', () => {
    const top = pointOnCircle(0, 10)
    expect(top.x).toBeCloseTo(0)
    expect(top.y).toBeCloseTo(-10)
    const right = pointOnCircle(0.25, 10)
    expect(right.x).toBeCloseTo(10)
    expect(right.y).toBeCloseTo(0)
  })
})

describe('arcPath', () => {
  it('draws the short way round from one turn to the other, clockwise', () => {
    // From the top to the right side of a circle of radius 10: a quarter, so the small arc (0) clockwise (1).
    expect(arcPath(0, 0.25, 10)).toBe('M 0 -10 A 10 10 0 0 1 10 0')
  })

  it('uses the big arc for more than half the circle', () => {
    expect(arcPath(0, 0.75, 10)).toBe('M 0 -10 A 10 10 0 1 1 -10 0')
  })
})

// The hand's clock comes from the browser (see minigames/tests/clockTime.test.ts).
describe('handTurn at the edges of its clock', () => {
  it('is at the top (turn 0) for a time just under 0 or not a number, never at a minus turn', () => {
    expect(handTurn(-16.7, 1000)).toBe(0)
    expect(handTurn(Number.NaN, 1000)).toBe(0)
  })

  it('is always somewhere on the circle (0 up to 1), however long it has run', () => {
    for (const elapsed of [999.9, 1000, 12_345, 1e9]) {
      const hand = handTurn(elapsed, 1000)
      expect(hand).toBeGreaterThanOrEqual(0)
      expect(hand).toBeLessThan(1)
    }
  })

  it('runs out exactly at the last turn, not just before', () => {
    expect(timerRanOut(TIMER_TURNS * 1000 - 1, 1000)).toBe(false)
    expect(timerRanOut(TIMER_TURNS * 1000, 1000)).toBe(true)
  })
})
