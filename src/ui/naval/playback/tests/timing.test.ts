import { describe, expect, it } from 'vitest'
import { BALL_FLIGHT_MS, BALL_GAP_MS } from '../../../../config/naval'
import type { BoardingEvent, BroadsideEvent, RifleEvent, SailEvent } from '../../../../naval/events'
import { BOARDING_REVEAL_MS, playbackBeatsMs, RIFLE_BEATS_MS } from '../timing'

const broadside: BroadsideEvent = { kind: 'broadside', shipId: 'p1', targetId: 'e1', side: 'port', from: { x: 1, y: 1 }, to: { x: 1, y: 4 }, cannons: 3, hits: 1, damage: 2, sunk: false }
const volley = { shots: 2, hits: 1, riflemenKilled: 1, crewKilled: 0 }
const rifles: RifleEvent = { kind: 'rifles', shipId: 'p1', targetId: 'e1', shooterName: 'A', targetName: 'B', shooterSide: 'player', shooterRiflemen: 2, targetRiflemen: 2, volley, reply: null }
const boarding: BoardingEvent = { kind: 'boarding', shipId: 'p1', targetId: 'e1', from: { x: 1, y: 1 }, to: { x: 2, y: 1 }, outcome: 'taken' }

describe('when each beat of a playback comes', () => {
  it('lands one cannonball a beat, each a gap after the one before', () => {
    expect(playbackBeatsMs(broadside)).toEqual([BALL_FLIGHT_MS, BALL_FLIGHT_MS + BALL_GAP_MS, BALL_FLIGHT_MS + 2 * BALL_GAP_MS])
    expect(playbackBeatsMs({ ...broadside, cannons: 0 })).toEqual([])
  })

  it('drops the rifle card’s targets, then the shooters if anyone shot back', () => {
    expect(playbackBeatsMs(rifles)).toEqual([RIFLE_BEATS_MS.defendersFall])
    expect(playbackBeatsMs({ ...rifles, reply: volley })).toEqual([RIFLE_BEATS_MS.defendersFall, RIFLE_BEATS_MS.attackersFall])
  })

  it('shows a boarding’s result halfway through its banner, and a boarding starting has no beat', () => {
    expect(playbackBeatsMs(boarding)).toEqual([BOARDING_REVEAL_MS])
    expect(playbackBeatsMs({ ...boarding, outcome: 'starts' })).toEqual([])
  })

  it('gives a sail no beats', () => {
    const sail: SailEvent = { kind: 'sail', shipId: 'p1', path: [], startFacing: 'up' }
    expect(playbackBeatsMs(sail)).toEqual([])
  })
})
