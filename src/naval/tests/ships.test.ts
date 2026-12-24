import { describe, expect, it } from 'vitest'
import { CANNONS_PER_SIDE, CREW_PER_CANNON, SHIP_HULL, SHIP_MOVE } from '../../config/naval'
import { makeShip, movesLeft, readyForTurn, workingCannons } from '../ships'
import { makeTestShip } from './testNaval'

describe('ships', () => {
  it('start with a full hull and nothing done yet', () => {
    const ship = makeShip({ id: 'p1', side: 'player', tile: { x: 1, y: 2 }, facing: 'right', riflemen: 3, crew: 8 })
    expect(ship).toMatchObject({ hull: SHIP_HULL, maxHull: SHIP_HULL, riflemen: 3, crew: 8, movesUsed: 0, firedPort: false, firedStarboard: false, riflesFired: false, done: false })
  })

  it(`work one cannon per ${CREW_PER_CANNON} crew, up to ${CANNONS_PER_SIDE} a side`, () => {
    expect(workingCannons(makeTestShip({ id: 'a', crew: 0 }))).toBe(0)
    expect(workingCannons(makeTestShip({ id: 'a', crew: CREW_PER_CANNON * 2 + 1 }))).toBe(2)
    expect(workingCannons(makeTestShip({ id: 'a', crew: 99 }))).toBe(CANNONS_PER_SIDE)
  })

  it('get everything back at the start of a turn', () => {
    const tired = makeTestShip({ id: 'a', movesUsed: 4, firedPort: true, firedStarboard: true, riflesFired: true, done: true })
    expect(readyForTurn(tired)).toMatchObject({ movesUsed: 0, firedPort: false, firedStarboard: false, riflesFired: false, done: false })
  })

  it(`have ${SHIP_MOVE} moves a turn, less what they've used (none used if the count is missing)`, () => {
    expect(movesLeft(makeTestShip({ id: 'a' }))).toBe(SHIP_MOVE)
    expect(movesLeft(makeTestShip({ id: 'a', movesUsed: 3 }))).toBe(SHIP_MOVE - 3)
    expect(movesLeft(makeTestShip({ id: 'a', movesUsed: undefined }))).toBe(SHIP_MOVE)
  })
})
