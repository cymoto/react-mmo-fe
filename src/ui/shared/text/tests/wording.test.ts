import { describe, expect, it } from 'vitest'
import { countOf, formatPercent, rangeText } from '../wording'
import { capitalize, lowerFirst } from '../capitalize'
import { disabledFor } from '../disabledFor'
import { kindsWithSome } from '../kindsWithSome'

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

describe('capitalize', () => {
  it('raises only the first letter', () => {
    expect(capitalize('the stolen bell of Ashmoor')).toBe('The stolen bell of Ashmoor')
  })

  it('leaves empty text alone', () => {
    expect(capitalize('')).toBe('')
  })
})

describe('lowerFirst', () => {
  it('lowers only the first letter', () => {
    expect(lowerFirst('Hits one enemy up to 3 away')).toBe('hits one enemy up to 3 away')
  })
})

describe('disabledFor', () => {
  it('greys the button out and shows the reason on hover', () => {
    expect(disabledFor('Not enough copper')).toEqual({ disabled: true, title: 'Not enough copper' })
  })

  it('leaves the button working, with no hover text, when there is no reason', () => {
    expect(disabledFor(null)).toEqual({ disabled: false, title: undefined })
  })
})

describe('kindsWithSome', () => {
  it('keeps only the kinds there is some of, in the order given', () => {
    const amounts: Record<string, number> = { arrows: 3, gunpowder: 0, crystals: 1 }
    expect(kindsWithSome(['crystals', 'gunpowder', 'arrows'], (kind) => amounts[kind])).toEqual(['crystals', 'arrows'])
  })

  it('is empty when there is none of anything', () => {
    expect(kindsWithSome(['arrows'], () => 0)).toEqual([])
  })
})
