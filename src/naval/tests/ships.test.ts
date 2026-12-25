import { describe, expect, it } from 'vitest'
import { DEFAULT_SHIP_KIND } from '../../config/naval'
import { SAILORS_TO_SAIL, SHIP_KINDS, WALL_CANNON_HP } from '../../config/port'
import { cannonsOnSide, cannonsReady, cannonsReadyOn, makeShip, movesLeft, readyForTurn, shipMove } from '../ships'
import { makeTestShip } from './testNaval'

describe('ships', () => {
  it('start with their kind’s full hull and nothing done yet', () => {
    const ship = makeShip({ id: 'p1', kind: 'ship-of-the-line', side: 'player', tile: { x: 1, y: 2 }, facing: 'right', riflemen: 3, crew: 8 })
    const hull = SHIP_KINDS['ship-of-the-line'].hull
    expect(ship).toMatchObject({ kind: 'ship-of-the-line', hull, maxHull: hull, riflemen: 3, crew: 8, movesUsed: 0, cannonsFired: 0, firedPort: false, firedStarboard: false, riflesFired: false, done: false })
  })

  it('get their side’s default kind when none is given', () => {
    const player = makeShip({ id: 'p1', side: 'player', tile: { x: 0, y: 0 }, facing: 'right', riflemen: 0, crew: 4 })
    const enemy = makeShip({ id: 'e1', side: 'enemy', tile: { x: 0, y: 0 }, facing: 'left', riflemen: 0, crew: 4 })
    expect(player).toMatchObject({ kind: DEFAULT_SHIP_KIND.player, hull: SHIP_KINDS[DEFAULT_SHIP_KIND.player].hull })
    expect(enemy.kind).toBe(DEFAULT_SHIP_KIND.enemy)
  })

  it('give a wall cannon its own hull', () => {
    const wall = makeShip({ id: 'w1', kind: 'wall-cannon', side: 'player', tile: { x: 0, y: 3 }, facing: 'up', riflemen: 0, crew: 0 })
    expect(wall).toMatchObject({ hull: WALL_CANNON_HP, maxHull: WALL_CANNON_HP })
  })

  it('get everything back at the start of a turn', () => {
    const tired = makeTestShip({ id: 'a', movesUsed: 4, cannonsFired: 3, firedPort: true, firedStarboard: true, riflesFired: true, done: true })
    expect(readyForTurn(tired)).toMatchObject({ movesUsed: 0, cannonsFired: 0, firedPort: false, firedStarboard: false, riflesFired: false, done: false })
  })
})

describe('sailing needs a crew', () => {
  it('has the kind’s moves a turn, less what it has used (none used if the count is missing)', () => {
    const skiff = makeTestShip({ id: 'a', kind: 'skiff' })
    expect(shipMove(skiff)).toBe(SHIP_KINDS.skiff.move)
    expect(movesLeft(skiff)).toBe(SHIP_KINDS.skiff.move)
    expect(movesLeft({ ...skiff, movesUsed: 3 })).toBe(SHIP_KINDS.skiff.move - 3)
    expect(movesLeft({ ...skiff, movesUsed: undefined })).toBe(SHIP_KINDS.skiff.move)
  })

  it(`can't sail at all with fewer than ${SAILORS_TO_SAIL} sailor aboard`, () => {
    expect(movesLeft(makeTestShip({ id: 'a', crew: SAILORS_TO_SAIL - 1 }))).toBe(0)
    expect(movesLeft(makeTestShip({ id: 'a', crew: SAILORS_TO_SAIL }))).toBeGreaterThan(0)
  })

  it('never lets a wall cannon move', () => {
    expect(movesLeft(makeTestShip({ id: 'w', kind: 'wall-cannon', crew: 0 }))).toBe(0)
  })
})

describe('firing needs a sailor per cannon, beyond the one steering', () => {
  const escort = makeTestShip({ id: 'a', kind: 'escort', crew: 99 })

  it('splits the kind’s cannons between the sides', () => {
    expect(cannonsOnSide(escort, 'port')).toBe(2)
    expect(cannonsOnSide(escort, 'starboard')).toBe(2)
  })

  it('fires every cannon on a side with crew to spare', () => {
    expect(cannonsReady(escort, 'port')).toBe(2)
    expect(cannonsReadyOn(escort, ['port', 'starboard'])).toBe(4)
  })

  it('fires one cannon a turn with 2 crew: one steers, one fires (n)', () => {
    const twoCrew = { ...escort, crew: 2 }
    expect(cannonsReady(twoCrew, 'port')).toBe(1)
    expect(cannonsReadyOn(twoCrew, ['port', 'starboard'])).toBe(1)
    // Once that one cannon has fired, nobody is left to fire the other side.
    expect(cannonsReady({ ...twoCrew, cannonsFired: 1, firedPort: true }, 'starboard')).toBe(0)
  })

  it('fires nothing with only the one who steers, or nobody', () => {
    expect(cannonsReady({ ...escort, crew: SAILORS_TO_SAIL }, 'port')).toBe(0)
    expect(cannonsReady({ ...escort, crew: 0 }, 'port')).toBe(0)
  })

  it('fires nothing from a side that already fired this turn', () => {
    expect(cannonsReady({ ...escort, firedPort: true, cannonsFired: 2 }, 'port')).toBe(0)
    expect(cannonsReady({ ...escort, firedPort: true, cannonsFired: 2 }, 'starboard')).toBe(2)
  })

  it('fires nothing from a Transport', () => {
    expect(cannonsReadyOn(makeTestShip({ id: 't', kind: 'transport', crew: 9 }), ['port', 'starboard'])).toBe(0)
  })

  it('lets a wall cannon fire its one cannon with no crew', () => {
    const wall = makeTestShip({ id: 'w', kind: 'wall-cannon', crew: 0, riflemen: 0, facing: 'up' })
    expect(cannonsReady(wall, 'starboard')).toBe(1)
    expect(cannonsReady(wall, 'port')).toBe(0)
    expect(cannonsReady({ ...wall, firedStarboard: true, cannonsFired: 1 }, 'starboard')).toBe(0)
  })
})
