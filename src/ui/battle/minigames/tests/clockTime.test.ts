import { describe, expect, it } from 'vitest'
import { startedMs } from '../clockTime'

// The quick-time games read their time from the browser's clock, which can hand back a time a
// touch before the game began (just under 0), and a broken sum could give "not a number".
describe('startedMs: a clock time the games can count on', () => {
  it('keeps a time of 0 or more as it is', () => {
    expect(startedMs(0)).toBe(0)
    expect(startedMs(16.7)).toBe(16.7)
    expect(startedMs(1e9)).toBe(1e9)
  })

  it('treats a time under 0 as the very start', () => {
    expect(startedMs(-0.5)).toBe(0)
    expect(startedMs(-1000)).toBe(0)
  })

  it('treats a time that is not a number as the very start', () => {
    expect(startedMs(Number.NaN)).toBe(0)
  })
})
