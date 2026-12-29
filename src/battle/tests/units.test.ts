import { describe, expect, it } from 'vitest'
import { moveRangeFor } from '../units'

describe('moveRangeFor', () => {
  // 3 tiles plus 1 for every 5 Agility.
  it.each([
    [0, 3],
    [4, 3],
    [5, 4],
    [10, 5],
  ])('%i Agility walks %i tiles', (agility, tiles) => {
    expect(moveRangeFor(agility)).toBe(tiles)
  })
})
