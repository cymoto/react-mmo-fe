import { describe, expect, it } from 'vitest'
import { MILLISECONDS_PER_HOUR, MILLISECONDS_PER_MINUTE, MILLISECONDS_PER_SECOND, MINUTES_PER_HOUR, SECONDS_PER_HOUR, SECONDS_PER_MINUTE, wholeMinutesIn } from '../timeUnits'

describe('time units', () => {
  it('counts milliseconds in a second, a minute and an hour', () => {
    expect(MILLISECONDS_PER_SECOND).toBe(1000)
    expect(SECONDS_PER_MINUTE).toBe(60)
    expect(MINUTES_PER_HOUR).toBe(60)
    expect(SECONDS_PER_HOUR).toBe(3600)
    expect(MILLISECONDS_PER_MINUTE).toBe(60_000)
    expect(MILLISECONDS_PER_HOUR).toBe(3_600_000)
  })

  it.each([
    [0, 0],
    [29_999, 0],
    [30_000, 1],
    [10 * 60_000, 10],
  ])('wholeMinutesIn(%i) is %i (rounded to the nearest minute)', (ms, minutes) => {
    expect(wholeMinutesIn(ms)).toBe(minutes)
  })
})
