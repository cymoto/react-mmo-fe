import { describe, expect, it } from 'vitest'
import { compareNumbers, compareScoreLists, inOrder, type Ranking } from '../ranking'

describe('compareNumbers', () => {
  it('puts the smaller number first', () => {
    expect(compareNumbers(1, 2)).toBeLessThan(0)
    expect(compareNumbers(2, 1)).toBeGreaterThan(0)
    expect(compareNumbers(3, 3)).toBe(0)
  })

  it('treats two Infinities as a tie (where a - b would give NaN)', () => {
    expect(compareNumbers(Infinity, Infinity)).toBe(0)
    expect(compareNumbers(5, Infinity)).toBeLessThan(0)
    expect(compareNumbers(-Infinity, -Infinity)).toBe(0)
  })
})

describe('compareScoreLists', () => {
  it('lets the first number that differs decide', () => {
    expect(compareScoreLists([0, 9], [1, 0])).toBeLessThan(0)
    expect(compareScoreLists([1, 0, 5], [1, 0, 2])).toBeGreaterThan(0)
  })

  it('is a tie when every number matches, or both lists are empty', () => {
    expect(compareScoreLists([1, 2, 3], [1, 2, 3])).toBe(0)
    expect(compareScoreLists([], [])).toBe(0)
  })

  it('moves on to the next number when both are Infinity ("can’t get there")', () => {
    expect(compareScoreLists([Infinity, 1], [Infinity, 2])).toBeLessThan(0)
  })
})

describe('inOrder', () => {
  const byLength: Ranking<string> = (a, b) => a.length - b.length
  const alphabetical: Ranking<string> = (a, b) => a.localeCompare(b)

  it('uses the first ranking, and the next one only on a tie', () => {
    expect(['ccc', 'bb', 'aa', 'd'].sort(inOrder([byLength, alphabetical]))).toEqual(['d', 'aa', 'bb', 'ccc'])
  })

  it('is a tie when every ranking says so', () => {
    expect(inOrder([byLength])('ab', 'cd')).toBe(0)
    expect(inOrder<string>([])('a', 'b')).toBe(0)
  })
})
