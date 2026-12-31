import { describe, expect, it } from 'vitest'
import { startedMs } from '../clockTime'

// The quick-time games read their time from the browser's clock, which can hand back a time a
// touch before the game began (just under 0), and a broken sum could give "not a number".
describe('startedMs: a clock time the games can count on', () => {
  it.each([0, 16.7, 1e9])('keeps a time of 0 or more as it is (%d)', (ms) => {
    expect(startedMs(ms)).toBe(ms)
  })

  it.each([-0.5, -1000, Number.NaN])('treats %d (under 0, or not a number) as the very start', (ms) => {
    expect(startedMs(ms)).toBe(0)
  })
})
