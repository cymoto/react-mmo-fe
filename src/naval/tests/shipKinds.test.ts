import { describe, expect, it } from 'vitest'
import { CANNON_RANGE, CANNON_SPREAD, DEFAULT_SHIP_KIND } from '../../config/naval'
import { SHIP_KINDS, WALL_CANNON_HP, WALL_CANNON_RANGE } from '../../config/port'
import { isWallCannon, kindOf, splitCannons, unitStats } from '../shipKinds'
import { makeTestShip } from './testNaval'

describe('ship kinds in battle', () => {
  it('split a kind’s cannons half a side, rounding down for the port side', () => {
    expect(splitCannons(4)).toEqual({ port: 2, starboard: 2 })
    expect(splitCannons(5)).toEqual({ port: 2, starboard: 3 })
    expect(splitCannons(0)).toEqual({ port: 0, starboard: 0 })
  })

  it('take hull, moves and cannons from the kind', () => {
    expect(unitStats('escort')).toMatchObject({ hull: SHIP_KINDS.escort.hull, move: SHIP_KINDS.escort.move, portCannons: 2, starboardCannons: 2 })
    expect(unitStats('ship-of-the-line')).toMatchObject({ portCannons: 4, starboardCannons: 4, move: SHIP_KINDS['ship-of-the-line'].move })
    expect(unitStats('raider')).toMatchObject({ portCannons: 3, starboardCannons: 3, cannonRange: CANNON_RANGE, cannonSpread: CANNON_SPREAD, needsCrew: true })
  })

  it('give a Transport no broadsides at all', () => {
    expect(unitStats('transport')).toMatchObject({ portCannons: 0, starboardCannons: 0 })
  })

  it('make a wall cannon a gun that never moves: one cannon straight out along its row, no crew needed', () => {
    expect(unitStats('wall-cannon')).toEqual({
      hull: WALL_CANNON_HP,
      move: 0,
      portCannons: 0,
      starboardCannons: 1,
      cannonRange: WALL_CANNON_RANGE,
      cannonSpread: 0,
      needsCrew: false,
    })
  })

  it('treat a ship saved without a kind as the default kind for its side', () => {
    const old = { ...makeTestShip({ id: 'a' }), kind: undefined }
    expect(kindOf(old)).toBe(DEFAULT_SHIP_KIND.player)
    expect(kindOf({ ...old, side: 'enemy' })).toBe(DEFAULT_SHIP_KIND.enemy)
    expect(kindOf(makeTestShip({ id: 'b', kind: 'raider' }))).toBe('raider')
  })

  it('tell a wall cannon from a ship', () => {
    expect(isWallCannon(makeTestShip({ id: 'w', kind: 'wall-cannon' }))).toBe(true)
    expect(isWallCannon(makeTestShip({ id: 's' }))).toBe(false)
  })
})
