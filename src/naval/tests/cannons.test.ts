import { describe, expect, it } from 'vitest'
import { CANNON_DAMAGE, CANNON_RANGE, CANNON_SPREAD } from '../../config/naval'
import { SAILORS_TO_SAIL, WALL_CANNON_RANGE } from '../../config/port'
import { broadsideTargets, canFireSide, fireBroadside, inBroadside } from '../cannons'
import { canSail } from '../movement'
import { findShip } from '../navalBattle'
import { cannonsOnSide } from '../ships'
import { diceRolling, fixedDice, makeTestBattle, makeTestShip } from './testNaval'

// Facing up, so port (left) is to the west and starboard (right) to the east.
const gunship = makeTestShip({ id: 'p1', tile: { x: 7, y: 5 }, facing: 'up' })
const westEnemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 5 } })
// The cannons on one side of the test ship (its kind's cannons, half a side).
const cannonsASide = cannonsOnSide(gunship, 'port')
const enemyHull = westEnemy.maxHull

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
    expect(findShip(battle, 'e1')?.hull).toBe(enemyHull - cannonsASide * CANNON_DAMAGE)
    expect(findShip(battle, 'p1')).toMatchObject({ firedPort: true, firedStarboard: false })
    expect(battle.events[0]).toMatchObject({ kind: 'broadside', shipId: 'p1', targetId: 'e1', cannons: cannonsASide, hits: cannonsASide })
  })

  it('note which ball hit and which missed, in the order they were fired, so the screen can drop the hull ball by ball', () => {
    // Hit, miss, hit, miss... (a roll under the hit chance hits).
    const rolls = Array.from({ length: cannonsASide }, (_, index) => (index % 2 === 0 ? 0 : 0.99))
    const battle = fireBroadside(makeTestBattle([gunship, westEnemy]), 'p1', 'port', 'e1', diceRolling(rolls))
    const expected = rolls.map((roll) => roll === 0)
    expect(battle.events[0]).toMatchObject({ balls: expected, hits: expected.filter(Boolean).length })
  })

  it('can miss', () => {
    const battle = fireBroadside(makeTestBattle([gunship, westEnemy]), 'p1', 'port', 'e1', fixedDice(0.99))
    expect(findShip(battle, 'e1')?.hull).toBe(enemyHull)
  })

  it('fire one cannon per sailor beyond the one steering, and none with no crew', () => {
    const shortHanded = { ...gunship, crew: SAILORS_TO_SAIL + 1 }
    const battle = fireBroadside(makeTestBattle([shortHanded, westEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')?.hull).toBe(enemyHull - CANNON_DAMAGE)
    const noCrew = makeTestBattle([{ ...gunship, crew: 0 }, westEnemy])
    expect(fireBroadside(noCrew, 'p1', 'port', 'e1', fixedDice(0))).toBe(noCrew)
  })

  it('fire each side once a turn (both sides are fine)', () => {
    const eastEnemy = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 9, y: 5 } })
    let battle = fireBroadside(makeTestBattle([gunship, westEnemy, eastEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    const afterPort = battle
    expect(fireBroadside(battle, 'p1', 'port', 'e1', fixedDice(0))).toBe(afterPort)
    battle = fireBroadside(battle, 'p1', 'starboard', 'e2', fixedDice(0))
    expect(findShip(battle, 'e2')?.hull).toBeLessThan(enemyHull)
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
    expect(after.events[0]).toMatchObject({ sunk: true, damage: cannonsASide * CANNON_DAMAGE })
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

describe('the crew rule across both broadsides', () => {
  it('lets 2 crew fire just one cannon a turn, whichever side fires first (n)', () => {
    const eastEnemy = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 9, y: 5 } })
    const twoCrew = { ...gunship, crew: 2 }
    const battle = fireBroadside(makeTestBattle([twoCrew, westEnemy, eastEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    expect(battle.events[0]).toMatchObject({ cannons: 1, hits: 1 })
    expect(findShip(battle, 'p1')).toMatchObject({ cannonsFired: 1 })
    expect(canFireSide(battle, findShip(battle, 'p1')!, 'starboard')).toBe(false)
    expect(fireBroadside(battle, 'p1', 'starboard', 'e2', fixedDice(0))).toBe(battle)
  })

  it('lets a ship with crew to spare fire both sides in full', () => {
    const eastEnemy = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 9, y: 5 } })
    let battle = fireBroadside(makeTestBattle([{ ...gunship, crew: 99 }, westEnemy, eastEnemy]), 'p1', 'port', 'e1', fixedDice(0))
    battle = fireBroadside(battle, 'p1', 'starboard', 'e2', fixedDice(0))
    expect(findShip(battle, 'p1')!.cannonsFired).toBe(cannonsASide * 2)
  })

  it('gives a Transport no broadsides', () => {
    const transport = makeTestShip({ id: 'p1', kind: 'transport', tile: { x: 7, y: 5 }, facing: 'up', crew: 9 })
    const battle = makeTestBattle([transport, westEnemy])
    expect(broadsideTargets(battle, transport, 'port')).toEqual([])
  })
})

describe('wall cannons', () => {
  // Wall cannons stand facing up the wall, so their starboard side looks out to sea (east).
  const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 4 }, facing: 'up', crew: 0, riflemen: 0 })

  it(`fire straight out along their row, up to ${WALL_CANNON_RANGE} tiles`, () => {
    expect(inBroadside(wall, 'starboard', { x: WALL_CANNON_RANGE, y: 4 })).toBe(true)
    expect(inBroadside(wall, 'starboard', { x: WALL_CANNON_RANGE + 1, y: 4 })).toBe(false)
    expect(inBroadside(wall, 'starboard', { x: 2, y: 5 })).toBe(false)
  })

  it('fire their one cannon with no crew, once a turn', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', kind: 'skiff', tile: { x: 3, y: 4 } })
    const battle = fireBroadside(makeTestBattle([wall, pirate]), 'w1', 'starboard', 'e1', fixedDice(0))
    expect(battle.events[0]).toMatchObject({ kind: 'broadside', cannons: 1, hits: 1, damage: CANNON_DAMAGE })
    expect(fireBroadside(battle, 'w1', 'starboard', 'e1', fixedDice(0))).toBe(battle)
  })

  it('can be shot and knocked out, and losing the last one (with no ships) loses the raid', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 1, y: 4 }, facing: 'up' })
    const battle = fireBroadside(makeTestBattle([{ ...wall, hull: 1 }, pirate]), 'e1', 'port', 'w1', fixedDice(0))
    expect(findShip(battle, 'w1')).toBeUndefined()
    expect(battle.result).toBe('lost')
  })
})
