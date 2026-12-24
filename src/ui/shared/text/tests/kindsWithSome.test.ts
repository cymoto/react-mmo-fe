import { describe, expect, it } from 'vitest'
import { kindsWithSome } from '../kindsWithSome'

describe('kindsWithSome', () => {
  it('keeps only the kinds there is some of, in the order given', () => {
    const amounts: Record<string, number> = { arrows: 3, gunpowder: 0, crystals: 1 }
    expect(kindsWithSome(['crystals', 'gunpowder', 'arrows'], (kind) => amounts[kind])).toEqual(['crystals', 'arrows'])
  })

  it('is empty when there is none of anything', () => {
    expect(kindsWithSome(['arrows'], () => 0)).toEqual([])
  })
})
