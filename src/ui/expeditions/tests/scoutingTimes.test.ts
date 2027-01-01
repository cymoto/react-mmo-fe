/**
 * The scouting party times as the screens say them (scoutingTimes.ts): how long a party will be
 * away, and the live countdown beside a busy hero ("Scouting, back in 12:34").
 */
import { describe, expect, it } from 'vitest'
import { busyMarkWords, tripTimeWords } from '../scoutingTimes'

describe('a trip time', () => {
  // it.each runs the same test once per row: [what it shows, the trip's length in minutes, the words].
  it.each([
    ['says how long the party will be away, in minutes', 30, 'Back in about 30 minutes'],
    ['says hours for a long trip', 70, 'Back in about 1 hour 10 minutes'],
  ])('%s', (_what, minutes, words) => {
    expect(tripTimeWords(minutes * 60_000)).toBe(words)
  })
})

describe('a busy hero mark', () => {
  // Rows: [what it shows, why they're busy, until when (ms), the time now (ms), the words].
  it.each([
    ['counts down to when a scouting hero is back', 'Scouting', 1_000 + 754_000, 1_000, 'Scouting, back in 12:34'],
    ['counts down to when a worn out hero is ready again', 'Worn out', 482_000, 0, 'Worn out, ready in 8:02'],
    ['never counts below 0:00 once the time has passed', 'Scouting', 5_000, 9_000, 'Scouting, back in 0:00'],
  ] as const)('%s', (_what, kind, until, now, words) => {
    expect(busyMarkWords({ kind, until }, now)).toBe(words)
  })

  it('is nothing for a hero who is not busy', () => {
    expect(busyMarkWords(null, 0)).toBeNull()
  })
})
