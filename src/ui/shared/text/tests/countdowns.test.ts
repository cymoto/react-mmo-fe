import { describe, expect, it } from 'vitest'
import { CONVOY_EVERY_MS } from '../../../../config/map'
import { clockCountdown, msUntilNextConvoy, secondsUntil, secondsUntilNextConvoy } from '../countdowns'
import { formatDuration } from '../formatDuration'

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

describe('formatDuration', () => {
  it('shows seconds under a minute', () => {
    expect(formatDuration(40)).toBe('40 seconds')
    expect(formatDuration(1)).toBe('1 second')
    expect(formatDuration(0)).toBe('0 seconds')
  })

  it('drops the seconds from a minute up', () => {
    expect(formatDuration(5 * 60 + 30)).toBe('5 minutes')
    expect(formatDuration(60)).toBe('1 minute')
  })

  it('shows hours and minutes, leaving out a zero part', () => {
    expect(formatDuration(2 * 3600 + 5 * 60)).toBe('2 hours 5 minutes')
    expect(formatDuration(3600)).toBe('1 hour')
  })
})

// Countdowns are worked out from clocks, so they can be handed times just past, part seconds,
// or (after a broken sum) not a number. They must still read as a countdown, never "-1:-1" or "".
describe('countdowns with odd times', () => {
  it('a clock countdown for a time already past reads 0:00', () => {
    expect(clockCountdown(0)).toBe('0:00')
    expect(clockCountdown(-1_500)).toBe('0:00')
    expect(clockCountdown(Number.NaN)).toBe('0:00')
  })

  it('a duration under 0 or not a number reads 0 seconds, never nothing', () => {
    expect(formatDuration(-5)).toBe('0 seconds')
    expect(formatDuration(Number.NaN)).toBe('0 seconds')
  })

  it('a duration with a part second drops the part', () => {
    expect(formatDuration(40.6)).toBe('40 seconds')
  })
})
