import { describe, expect, it } from 'vitest'
import { percentText } from '../percentText'

describe('percentText', () => {
  it.each([
    [0.05, '5%'],
    [0.25, '25%'],
    [0.5, '50%'],
    [1, '100%'],
    [1.5, '150%'],
    [0.333, '33%'],
    [0, '0%'],
  ])('shows %f as %s (a whole percent)', (share, words) => {
    expect(percentText(share)).toBe(words)
  })
})
