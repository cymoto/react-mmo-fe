/**
 * The scouting party times as the screens say them (scoutingTimes.ts): how long a party will be
 * away, and the live countdown beside a busy hero ("Scouting, back in 12:34").
 */
import { describe, expect, it } from 'vitest'
import { busyMarkWords, tripTimeWords } from '../scoutingTimes'

describe('a trip time', () => {
  it('says how long the party will be away, in minutes', () => {
    expect(tripTimeWords(30 * 60_000)).toBe('Back in about 30 minutes')
  })

  it('says hours for a long trip', () => {
    expect(tripTimeWords(70 * 60_000)).toBe('Back in about 1 hour 10 minutes')
  })
})

describe('a busy hero mark', () => {
  it('counts down to when a scouting hero is back', () => {
    expect(busyMarkWords({ kind: 'Scouting', until: 1_000 + 754_000 }, 1_000)).toBe('Scouting, back in 12:34')
  })

  it('counts down to when a worn out hero is ready again', () => {
    expect(busyMarkWords({ kind: 'Worn out', until: 482_000 }, 0)).toBe('Worn out, ready in 8:02')
  })

  it('never counts below 0:00 once the time has passed', () => {
    expect(busyMarkWords({ kind: 'Scouting', until: 5_000 }, 9_000)).toBe('Scouting, back in 0:00')
  })

  it('is nothing for a hero who is not busy', () => {
    expect(busyMarkWords(null, 0)).toBeNull()
  })
})
