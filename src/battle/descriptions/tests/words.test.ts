import { describe, expect, it } from 'vitest'
import { percentText, plural, turnsText } from '../words'

describe('percentText', () => {
  it.each([
    { share: 0.5, expected: '50%' },
    { share: 0.25, expected: '25%' },
    { share: 1 / 3, expected: '33%' },
    { share: 1, expected: '100%' },
  ])('$share is "$expected"', ({ share, expected }) => {
    expect(percentText(share)).toBe(expected)
  })
})

describe('turnsText', () => {
  it.each([
    { turns: 1, expected: '1 turn' },
    { turns: 3, expected: '3 turns' },
    { turns: 0, expected: '0 turns' },
  ])('$turns is "$expected"', ({ turns, expected }) => {
    expect(turnsText(turns)).toBe(expected)
  })
})

describe('plural', () => {
  it('adds an "s" for any count but 1', () => {
    expect(plural('thrall', 1)).toBe('thrall')
    expect(plural('thrall', 2)).toBe('thralls')
    expect(plural('thrall', 0)).toBe('thralls')
  })
})
