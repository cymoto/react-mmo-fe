import { describe, expect, it } from 'vitest'
import { formatDuration } from '../formatDuration'

describe('formatDuration', () => {
  it('shows seconds under a minute', () => {
    expect(formatDuration(40)).toBe('40 seconds')
    expect(formatDuration(1)).toBe('1 second')
    expect(formatDuration(0)).toBe('0 seconds')
  })

  it('drops the seconds from a minute up', () => {
    expect(formatDuration(5 * 60 + 30)).toBe('5 minutes')
    expect(formatDuration(60)).toBe('1 minute')
  })

  it('shows hours and minutes, leaving out a zero part', () => {
    expect(formatDuration(2 * 3600 + 5 * 60)).toBe('2 hours 5 minutes')
    expect(formatDuration(3600)).toBe('1 hour')
  })
})
