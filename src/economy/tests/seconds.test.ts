import { describe, expect, it } from 'vitest'
import { MILLISECONDS_PER_SECOND, secondsBetween, wholeSecondsBetween } from '../seconds'

describe('counting seconds', () => {
  it('counts 1000 milliseconds as one second', () => {
    expect(MILLISECONDS_PER_SECOND).toBe(1000)
    expect(secondsBetween(5000, 6000)).toBe(1)
  })

  it('keeps the part of a second', () => {
    expect(secondsBetween(0, 2500)).toBe(2.5)
  })

  it('rounds down to whole seconds', () => {
    expect(wholeSecondsBetween(0, 2999)).toBe(2)
    expect(wholeSecondsBetween(1000, 1999)).toBe(0)
  })

  it('goes below 0 when the second moment is earlier (the clock went back)', () => {
    expect(secondsBetween(3000, 1000)).toBe(-2)
    // Rounding down goes further from 0: -1.5 seconds is -2 whole seconds.
    expect(wholeSecondsBetween(2500, 1000)).toBe(-2)
  })
})
