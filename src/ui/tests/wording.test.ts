import { describe, expect, it } from 'vitest'
import { countOf, formatPercent, rangeText } from '../wording'

describe('countOf', () => {
  it('uses the one-word form for exactly one', () => {
    expect(countOf(1, 'convoy')).toBe('1 convoy')
  })

  it('adds an s for any other count, zero included', () => {
    expect(countOf(3, 'convoy')).toBe('3 convoys')
    expect(countOf(0, 'raid')).toBe('0 raids')
  })

  it('takes a many-form for words that change more', () => {
    expect(countOf(1, 'convoy was', 'convoys were')).toBe('1 convoy was')
    expect(countOf(2, 'convoy was', 'convoys were')).toBe('2 convoys were')
  })
})

describe('formatPercent', () => {
  it('shows at most one decimal place', () => {
    expect(formatPercent(0.5)).toBe('50%')
    expect(formatPercent(0.125)).toBe('12.5%')
    expect(formatPercent(0.12345)).toBe('12.3%')
    expect(formatPercent(0)).toBe('0%')
  })
})

describe('rangeText', () => {
  it('shows one number when both ends match', () => {
    expect(rangeText(7, 7)).toBe('7')
  })

  it('shows a range otherwise', () => {
    expect(rangeText(5, 7)).toBe('5-7')
  })
})
