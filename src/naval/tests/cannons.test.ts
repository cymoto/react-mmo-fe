import { describe, expect, it } from 'vitest'
import { CANNON_DAMAGE, CANNON_RANGE, CANNON_SPREAD, CANNONS_PER_SIDE, CREW_PER_CANNON, SHIP_HULL } from '../../config/naval'
import { broadsideTargets, canFireSide, fireBroadside, inBroadside } from '../cannons'
import { canSail } from '../movement'
import { findShip } from '../navalBattle'
import { fixedDice, makeTestBattle, makeTestShip } from './testNaval'

// Facing up, so port (left) is to the west and starboard (right) to the east.
const gunship = makeTestShip({ id: 'p1', tile: { x: 7, y: 5 }, facing: 'up' })
const westEnemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 5 } })

describe('broadsides', () => {
  it(`cover a band ${CANNON_RANGE} tiles out to the side and one tile ahead or behind`, () => {
    expect(inBroadside(gunship, 'port', { x: 6, y: 5 })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 7 - CANNON_RANGE, y: 5 })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 6 - CANNON_RANGE, y: 5 })).toBe(false)
    expect(inBroadside(gunship, 'port', { x: 4, y: 4 })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 4, y: 6 })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 4, y: 7 })).toBe(false)
    // Straight ahead or on the other side is not port.
    expect(inBroadside(gunship, 'port', { x: 7, y: 2 })).toBe(false)
    expect(inBroadside(gunship, 'port', { x: 9, y: 5 })).toBe(false)
    expect(inBroadside(gunship, 'starboard', { x: 9, y: 5 })).toBe(true)
  })

  it('only aim at the other side’s ships', () => {
    const friend = makeTestShip({ id: 'p2', tile: { x: 5, y: 5 } })
    const battle = makeTestBattle([gunship, westEnemy, friend])
    expect(broadsideTargets(battle, gunship, 'port').map((ship) => ship.id)).toEqual(['e1'])
    expect(broadsideTargets(battle, gunship, 'starboard')).toEqual([])
  })

  it('fire every working cannon on that side, each hit knocking hull off', () => {
    const battle = fireBroadside(makeTestBattle([gunship, westEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')?.hull).toBe(SHIP_HULL - CANNONS_PER_SIDE * CANNON_DAMAGE)
    expect(findShip(battle, 'p1')).toMatchObject({ firedPort: true, firedStarboard: false })
    expect(battle.events[0]).toMatchObject({ kind: 'broadside', shipId: 'p1', targetId: 'e1', cannons: CANNONS_PER_SIDE, hits: CANNONS_PER_SIDE })
  })

  it('can miss', () => {
    const battle = fireBroadside(makeTestBattle([gunship, westEnemy]), 'p1', 'port', 'e1', fixedDice(0.99))
    expect(findShip(battle, 'e1')?.hull).toBe(SHIP_HULL)
  })

  it('fire fewer cannons with fewer crew, and none with no crew', () => {
    const shortHanded = { ...gunship, crew: CREW_PER_CANNON }
    const battle = fireBroadside(makeTestBattle([shortHanded, westEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')?.hull).toBe(SHIP_HULL - CANNON_DAMAGE)
    const noCrew = makeTestBattle([{ ...gunship, crew: 0 }, westEnemy])
    expect(fireBroadside(noCrew, 'p1', 'port', 'e1', fixedDice(0))).toBe(noCrew)
  })

  it('fire each side once a turn (both sides are fine)', () => {
    const eastEnemy = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 9, y: 5 } })
    let battle = fireBroadside(makeTestBattle([gunship, westEnemy, eastEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    const afterPort = battle
    expect(fireBroadside(battle, 'p1', 'port', 'e1', fixedDice(0))).toBe(afterPort)
    battle = fireBroadside(battle, 'p1', 'starboard', 'e2', fixedDice(0))
    expect(findShip(battle, 'e2')?.hull).toBeLessThan(SHIP_HULL)
  })

  it('sink a ship whose hull reaches 0, and sinking the last enemy wins', () => {
    const battle = fireBroadside(makeTestBattle([gunship, { ...westEnemy, hull: 2 }]), 'p1', 'port', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toBeUndefined()
    expect(battle.events[0]).toMatchObject({ sunk: true })
    expect(battle.result).toBe('won')
    expect(battle.log.join(' ')).toContain('sinks')
  })
})

describe('broadside edge cases', () => {
  it(`reach exactly ${CANNON_RANGE} tiles out, and not one more`, () => {
    expect(inBroadside(gunship, 'port', { x: 7 - CANNON_RANGE, y: 5 })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 7 - CANNON_RANGE - 1, y: 5 })).toBe(false)
  })

  it(`reach ${CANNON_SPREAD} tile ahead or behind, and not one more`, () => {
    expect(inBroadside(gunship, 'port', { x: 5, y: 5 - CANNON_SPREAD })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 5, y: 5 + CANNON_SPREAD })).toBe(true)
    expect(inBroadside(gunship, 'port', { x: 5, y: 5 - CANNON_SPREAD - 1 })).toBe(false)
  })

  it('never cover the ship’s own tile, or the far side', () => {
    expect(inBroadside(gunship, 'port', gunship.tile)).toBe(false)
    expect(inBroadside(gunship, 'port', { x: 9, y: 5 })).toBe(false)
    expect(inBroadside(gunship, 'starboard', { x: 9, y: 5 })).toBe(true)
  })

  it('keep the hull at 0, not below, when the ship sinks', () => {
    const battle = makeTestBattle([gunship, { ...westEnemy, hull: 1 }, makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 14, y: 0 } })])
    const after = fireBroadside(battle, 'p1', 'port', 'e1', fixedDice(0))
    expect(findShip(after, 'e1')).toBeUndefined()
    expect(after.events[0]).toMatchObject({ sunk: true, damage: CANNONS_PER_SIDE * CANNON_DAMAGE })
    expect(after.result).toBeNull()
  })

  it('leave the ship free to sail on, and to fire its other side, after one side fires', () => {
    const after = fireBroadside(makeTestBattle([gunship, westEnemy]), 'p1', 'port', 'e1', fixedDice(0.99))
    const ship = findShip(after, 'p1')!
    expect(canSail(after, ship)).toBe(true)
    expect(canFireSide(after, ship, 'port')).toBe(false)
    expect(canFireSide(after, ship, 'starboard')).toBe(true)
  })
})
