import { describe, expect, it } from 'vitest'
import { fitsTags } from '../tagMatch'

describe('fitsTags', () => {
  it('fits when every needed tag is there and no forbidden one is', () => {
    expect(fitsTags(['road', 'open'], ['road'], ['dark'])).toBe(true)
  })

  it('does not fit when a needed tag is missing', () => {
    expect(fitsTags(['road'], ['water'], [])).toBe(false)
  })

  it('does not fit when a forbidden tag is there', () => {
    expect(fitsTags(['road', 'dark'], [], ['dark'])).toBe(false)
  })

  it('fits anything when nothing is needed or forbidden', () => {
    expect(fitsTags([], [], [])).toBe(true)
  })
})
