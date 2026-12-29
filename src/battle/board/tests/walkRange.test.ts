import { describe, expect, it } from 'vitest'
import { makeTestUnit } from '../../tests/testUnit'
import { walkRangeLeft } from '../walkRange'

describe('walkRangeLeft', () => {
  it('is the whole move for anyone who hasn’t walked part of it before acting', () => {
    expect(walkRangeLeft(makeTestUnit({ moveRange: 3 }))).toBe(3)
  })

  it('is the rest of the move for the default captain after his first action, never below 0', () => {
    expect(walkRangeLeft(makeTestUnit({ moveRange: 3, splitTurn: { shot: true, slashed: false, stepsUsed: 1 } }))).toBe(2)
    expect(walkRangeLeft(makeTestUnit({ moveRange: 3, splitTurn: { shot: true, slashed: false, stepsUsed: 5 } }))).toBe(0)
  })
})
