import { describe, expect, it } from 'vitest'
import type { BoardingEvent, BroadsideEvent, NavalEvent, RifleEvent, SailEvent } from '../../../../naval/events'
import { findShip, type NavalBattle } from '../../../../naval/navalBattle'
import { makeTestBattle, makeTestShip } from '../../../../naval/tests/testNaval'
import { ballHits, battleWithLossesAsShown, type PlaybackSoFar } from '../lossesAsShown'

// Before the order: the player's p1 next to the pirate e1 (hull 10, 4 riflemen, 8 crew).
const p1 = makeTestShip({ id: 'p1', tile: { x: 4, y: 4 }, facing: 'up' })
const e1 = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 1, y: 4 }, hull: 10, maxHull: 10 })
const before = makeTestBattle([p1, e1])

// p1 fires 3 cannons at e1: hit, miss, hit, 2 hull each.
const broadside: BroadsideEvent = { kind: 'broadside', shipId: 'p1', targetId: 'e1', side: 'port', from: p1.tile, to: e1.tile, cannons: 3, hits: 2, balls: [true, false, true], damage: 4, sunk: false }
const afterBroadside = makeTestBattle([p1, { ...e1, hull: 6 }])

/** How far a playback of `events` has got: `shown` of them have played, and `beats` beats of the next one. */
const soFar = (events: NavalEvent[], shown: number, beats: number, from: NavalBattle = before): PlaybackSoFar => {
  return { before: from, events, playing: events.slice(shown), beats }
}

const hullOf = (battle: NavalBattle, id: string): number | undefined => findShip(battle, id)?.hull

describe('which cannonballs of a broadside hit', () => {
  it('goes by the balls the rules wrote down', () => {
    expect(ballHits(broadside)).toEqual([true, false, true])
  })

  it('counts the first `hits` balls as the hits for a broadside saved without them', () => {
    expect(ballHits({ ...broadside, balls: undefined })).toEqual([true, true, false])
  })
})

describe('a ship’s hull as the board draws it during a broadside', () => {
  it('stays whole before any ball lands', () => {
    expect(hullOf(battleWithLossesAsShown(afterBroadside, soFar([broadside], 0, 0)), 'e1')).toBe(10)
  })

  it('drops a step as each ball that hits lands, and not for a miss', () => {
    expect(hullOf(battleWithLossesAsShown(afterBroadside, soFar([broadside], 0, 1)), 'e1')).toBe(8)
    expect(hullOf(battleWithLossesAsShown(afterBroadside, soFar([broadside], 0, 2)), 'e1')).toBe(8)
    expect(hullOf(battleWithLossesAsShown(afterBroadside, soFar([broadside], 0, 3)), 'e1')).toBe(6)
  })

  it('is the battle as it is once the playback is over, or with no playback', () => {
    expect(battleWithLossesAsShown(afterBroadside, soFar([broadside], 1, 0))).toBe(afterBroadside)
    expect(battleWithLossesAsShown(afterBroadside, null)).toBe(afterBroadside)
  })

  it('keeps a later broadside’s damage back until it plays', () => {
    const second: BroadsideEvent = { ...broadside, side: 'starboard', balls: [true], cannons: 1, hits: 1, damage: 2 }
    const afterBoth = makeTestBattle([p1, { ...e1, hull: 4 }])
    expect(hullOf(battleWithLossesAsShown(afterBoth, soFar([broadside, second], 1, 0)), 'e1')).toBe(6)
  })
})

describe('a sinking ship during the playback', () => {
  const sinking: BroadsideEvent = { ...broadside, balls: [true, true, true], hits: 3, damage: 12, sunk: true }
  const afterSinking = makeTestBattle([p1])

  it('stays on the board, where it was hit, until its broadside has played', () => {
    const shown = battleWithLossesAsShown(afterSinking, soFar([sinking], 0, 1))
    expect(findShip(shown, 'e1')).toMatchObject({ tile: e1.tile, hull: 6 })
  })

  it('shows 0 hull, never below, once the last ball lands', () => {
    expect(hullOf(battleWithLossesAsShown(afterSinking, soFar([sinking], 0, 3)), 'e1')).toBe(0)
  })

  it('is gone once its broadside is over', () => {
    const later: SailEvent = { kind: 'sail', shipId: 'p1', path: [p1.tile, { x: 4, y: 3 }], startFacing: 'up' }
    expect(findShip(battleWithLossesAsShown(afterSinking, soFar([sinking, later], 1, 0)), 'e1')).toBeUndefined()
  })

  it('faces the way it sailed earlier in the playback', () => {
    const sailed: SailEvent = { kind: 'sail', shipId: 'e1', path: [{ x: 1, y: 6 }, { x: 1, y: 5 }, { x: 1, y: 4 }], startFacing: 'right', startSide: 'right' }
    const shown = battleWithLossesAsShown(afterSinking, soFar([sailed, sinking], 1, 0, makeTestBattle([p1, { ...e1, tile: { x: 1, y: 6 }, facing: 'right' }])))
    expect(findShip(shown, 'e1')).toMatchObject({ tile: e1.tile, facing: 'up', shownSide: 'right' })
  })
})

describe('riflemen and crew as the board draws them during the rifle card', () => {
  // p1's riflemen kill 2 of e1's riflemen and 1 sailor; e1's survivors kill 1 of p1's riflemen.
  const rifles: RifleEvent = {
    kind: 'rifles',
    shipId: 'p1',
    targetId: 'e1',
    shooterName: 'P',
    targetName: 'E',
    shooterSide: 'player',
    shooterRiflemen: 4,
    targetRiflemen: 4,
    volley: { shots: 4, hits: 3, riflemenKilled: 2, crewKilled: 1 },
    reply: { shots: 2, hits: 1, riflemenKilled: 1, crewKilled: 0 },
  }
  const afterRifles = makeTestBattle([{ ...p1, riflemen: 3 }, { ...e1, riflemen: 2, crew: 7 }])
  const men = (battle: NavalBattle, id: string) => {
    const ship = findShip(battle, id)!
    return { riflemen: ship.riflemen, crew: ship.crew }
  }

  it('keeps everyone standing until the card shows them fall', () => {
    const shown = battleWithLossesAsShown(afterRifles, soFar([rifles], 0, 0))
    expect(men(shown, 'e1')).toEqual({ riflemen: 4, crew: 8 })
    expect(men(shown, 'p1')).toEqual({ riflemen: 4, crew: 8 })
  })

  it('drops the target’s men first, then the shooters’ when the reply lands', () => {
    const first = battleWithLossesAsShown(afterRifles, soFar([rifles], 0, 1))
    expect(men(first, 'e1')).toEqual({ riflemen: 2, crew: 7 })
    expect(men(first, 'p1')).toEqual({ riflemen: 4, crew: 8 })
    const second = battleWithLossesAsShown(afterRifles, soFar([rifles], 0, 2))
    expect(men(second, 'p1')).toEqual({ riflemen: 3, crew: 8 })
  })
})

describe('a boarding’s result during the playback', () => {
  const taken: BoardingEvent = { kind: 'boarding', shipId: 'p1', targetId: 'e1', from: p1.tile, to: e1.tile, outcome: 'taken' }
  // Taken: e1 is the player's now, with 1 rifleman, 2 crew and half its hull; p1 lost 2 riflemen on deck.
  const afterTaking = makeTestBattle([{ ...p1, riflemen: 1 }, { ...e1, side: 'player', riflemen: 1, crew: 2, hull: 5, done: true }])

  it('keeps both ships as they were (the taken ship still the enemy’s) until the banner shows the result', () => {
    const shown = battleWithLossesAsShown(afterTaking, soFar([taken], 0, 0))
    expect(findShip(shown, 'e1')).toMatchObject({ side: 'enemy', riflemen: 4, crew: 8, hull: 10 })
    expect(findShip(shown, 'p1')).toMatchObject({ riflemen: 4 })
  })

  it('shows the ships as the boarding left them once the result is up', () => {
    const shown = battleWithLossesAsShown(afterTaking, soFar([taken], 0, 1))
    expect(findShip(shown, 'e1')).toMatchObject({ side: 'player', riflemen: 1, crew: 2, hull: 5 })
  })

  it('then keeps a later broadside at the taken ship back until it plays', () => {
    const shot: BroadsideEvent = { ...broadside, shipId: 'e2', targetId: 'e1', balls: [true], cannons: 1, hits: 1, damage: 2 }
    const afterShot = makeTestBattle([{ ...p1, riflemen: 1 }, { ...e1, side: 'player', riflemen: 1, crew: 2, hull: 3 }])
    expect(hullOf(battleWithLossesAsShown(afterShot, soFar([taken, shot], 1, 0)), 'e1')).toBe(5)
  })
})
