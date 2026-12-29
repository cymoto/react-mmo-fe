import { describe, expect, it } from 'vitest'
import { fitsTags } from '../tagMatch'

describe('fitsTags', () => {
  // A place fits when every needed tag is there and no forbidden one is.
  it.each([
    ['every needed tag is there and no forbidden one is', ['road', 'open'], ['road'], ['dark'], true],
    ['a needed tag is missing', ['road'], ['water'], [], false],
    ['a forbidden tag is there', ['road', 'dark'], [], ['dark'], false],
    ['nothing is needed or forbidden', [], [], [], true],
  ])('when %s: %s', (_when, tags, needs, forbids, fits) => {
    expect(fitsTags(tags, needs, forbids)).toBe(fits)
  })
})
