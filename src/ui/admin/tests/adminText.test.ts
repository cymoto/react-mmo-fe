import { describe, expect, it } from 'vitest'
import { MAX_GIFT_DIGITS } from '../../../config/gifts'
import { formatWhen, giftCountFrom, removeQuestion } from '../adminText'

describe('formatWhen', () => {
  it('is "never" for no time', () => {
    expect(formatWhen(null)).toBe('never')
  })

  it('writes a time as a date', () => {
    expect(formatWhen(Date.UTC(2026, 11, 28, 12))).toMatch(/2026/)
  })
})

describe('giftCountFrom', () => {
  it('reads a whole number above 0, dropping spaces and commas', () => {
    expect(giftCountFrom('5')).toBe('5')
    expect(giftCountFrom(' 1,000 ')).toBe('1000')
  })

  it('turns down 0, a minus, a part, letters and too many digits', () => {
    for (const typed of ['', '0', '-5', '1.5', 'five', '9'.repeat(MAX_GIFT_DIGITS + 1)]) expect(giftCountFrom(typed)).toBeNull()
  })
})

describe('removeQuestion', () => {
  it('names the email being removed', () => {
    expect(removeQuestion('friend@example.com')).toContain('Remove friend@example.com?')
  })
})
