import { describe, expect, it } from 'vitest'
import { CONVOY_EVERY_MS } from '../../../../config/map'
import { clockCountdown, msUntilNextConvoy, secondsUntil, secondsUntilNextConvoy } from '../countdowns'

describe('secondsUntil', () => {
  it('counts whole seconds, rounding a part second up', () => {
    expect(secondsUntil(5_000, 0)).toBe(5)
    expect(secondsUntil(5_001, 0)).toBe(6)
  })

  it('is 0 once the moment has passed', () => {
    expect(secondsUntil(1_000, 5_000)).toBe(0)
    expect(secondsUntil(5_000, 5_000)).toBe(0)
  })
})

describe('the next convoy', () => {
  it('is a whole period away just as one leaves', () => {
    expect(msUntilNextConvoy(0)).toBe(CONVOY_EVERY_MS)
    expect(msUntilNextConvoy(CONVOY_EVERY_MS * 3)).toBe(CONVOY_EVERY_MS)
  })

  it('counts down through the period', () => {
    expect(msUntilNextConvoy(CONVOY_EVERY_MS - 2_500)).toBe(2_500)
    expect(secondsUntilNextConvoy(CONVOY_EVERY_MS - 2_500)).toBe(3)
  })
})

describe('clockCountdown', () => {
  it('writes minutes and two-digit seconds', () => {
    expect(clockCountdown(42 * 60_000 + 7_000)).toBe('42:07')
    expect(clockCountdown(59_000)).toBe('0:59')
  })

  it('rounds a part second up, so it never shows 0:00 early', () => {
    expect(clockCountdown(100)).toBe('0:01')
  })
})
