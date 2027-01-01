/**
 * How long a hero is busy with a scouting party (n): the screens show a countdown on a busy hero,
 * "Scouting, back in 12:34" while the party is away and "Worn out, ready in 8:02" after a failed trip.
 * These rules say why and until when; the screen does the ticking clock.
 */
import { describe, expect, it } from 'vitest'
import { SCOUTING_MS_PER_STOP } from '../../../../config/scoutingParties'
import { scoutingBusyUntil, scoutingTripMs } from '../scoutingBusy'
import { archer, minutes, scoutingGame, swordsman, withScoutingParty } from './testScouting'

describe('scoutingTripMs', () => {
  it('is the time away for each stop, times the stops', () => {
    expect(scoutingTripMs(3)).toBe(3 * SCOUTING_MS_PER_STOP)
    expect(scoutingTripMs(5)).toBe(5 * SCOUTING_MS_PER_STOP)
  })
})

describe('scoutingBusyUntil', () => {
  const game = scoutingGame()

  it('is null for a hero who isn’t in any party', () => {
    expect(scoutingBusyUntil(withScoutingParty(game, [archer.id]), swordsman.id)).toBeNull()
  })

  it('while the party is away: "Scouting" until it gets back', () => {
    // The test party set off at 0 and gets back at 30 minutes.
    expect(scoutingBusyUntil(withScoutingParty(game, [archer.id]), archer.id)).toEqual({ kind: 'Scouting', until: minutes(30) })
  })

  it('back from a failed trip: "Worn out" until the rest is over', () => {
    const worn = { ...withScoutingParty(game, [archer.id], minutes(60)), lastTickAt: minutes(40) }
    expect(scoutingBusyUntil(worn, archer.id)).toEqual({ kind: 'Worn out', until: minutes(60) })
  })

  it('is null once the rest is over, even before the tick takes the party off the list', () => {
    const rested = { ...withScoutingParty(game, [archer.id], minutes(60)), lastTickAt: minutes(60) }
    expect(scoutingBusyUntil(rested, archer.id)).toBeNull()
  })
})
