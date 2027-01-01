import { describe, expect, it } from 'vitest'
import { idNumber, moveRangeFor } from '../units'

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

describe('idNumber', () => {
  it.each([
    { id: 'sailor-2', expected: '2' },
    { id: 'troop-guard-12', expected: '12' },
    { id: 'boss', expected: '' },
    { id: 'a3', expected: '' },
  ])('"$id" ends in "$expected"', ({ id, expected }) => {
    expect(idNumber(id)).toBe(expected)
  })
})
