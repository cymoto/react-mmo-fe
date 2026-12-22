import { describe, expect, it } from 'vitest'
import { rateText } from '../rateText'

describe('rateText', () => {
  it('shows 0 when nothing is made', () => {
    expect(rateText(0)).toBe('0')
  })

  it('shows whole numbers and up to two decimal places', () => {
    expect(rateText(3)).toBe('3')
    expect(rateText(0.1)).toBe('0.1')
    expect(rateText(0.05)).toBe('0.05')
    expect(rateText(1 / 3)).toBe('0.33')
  })
})
