import { describe, expect, it } from 'vitest'
import { moveRangeFor } from '../units'

describe('moveRangeFor', () => {
  it('is 3 tiles plus 1 for every 5 Agility', () => {
    expect(moveRangeFor(0)).toBe(3)
    expect(moveRangeFor(4)).toBe(3)
    expect(moveRangeFor(5)).toBe(4)
    expect(moveRangeFor(10)).toBe(5)
  })
})
