import { describe, expect, it } from 'vitest'
import { runNavalCommand } from '../../../naval/commands'
import { findShip } from '../../../naval/navalBattle'
import { makeTestBattle, makeTestShip } from '../../../naval/tests/testNaval'
import { escapeStep, modeAfterOrder, modeForPicked, nextShipToOrder, shipIdOf } from '../navalModes'

const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up' })
const second = makeTestShip({ id: 'p2', tile: { x: 10, y: 5 }, facing: 'up' })
const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 3 } })
const battle = makeTestBattle([ship, second, enemy])

describe('picking a ship', () => {
  it('steers it when it can sail, and opens its menu straight away when it can’t', () => {
    expect(modeForPicked(battle, ship)).toEqual({ kind: 'steering', shipId: 'p1' })
    const stuck = { ...ship, movesUsed: 99 }
    expect(modeForPicked(makeTestBattle([stuck, enemy]), stuck)).toMatchObject({ kind: 'acting', shipId: 'p1' })
  })
})

describe('after an order', () => {
  it('goes back to steering when the ship has moves left, to sail on', () => {
    expect(modeAfterOrder(battle, 'p1')).toEqual({ kind: 'steering', shipId: 'p1' })
  })

  it('reopens the menu when it can only fire, and lets go once it has nothing left or is gone', () => {
    const stuck = { ...ship, movesUsed: 99, tile: { x: 5, y: 3 } }
    expect(modeAfterOrder(makeTestBattle([stuck, enemy]), 'p1')).toMatchObject({ kind: 'acting' })
    const done = { ...ship, done: true }
    expect(modeAfterOrder(makeTestBattle([done, enemy]), 'p1')).toEqual({ kind: 'idle', viewing: null })
    expect(modeAfterOrder(makeTestBattle([enemy]), 'p1')).toEqual({ kind: 'idle', viewing: null })
  })
})

describe('Escape', () => {
  it('goes from picking a target back to the menu, on the same line', () => {
    const step = escapeStep({ kind: 'targeting', shipId: 'p1', order: 'port', line: 0, target: 1 }, ship)
    expect(step).toEqual({ next: { kind: 'acting', shipId: 'p1', line: 0 }, undoSail: false })
  })

  it('from the menu takes the sail back (still steering that ship), or just closes the menu if it hasn’t sailed', () => {
    const sailed = runNavalCommand(battle, { kind: 'move', shipId: 'p1', path: [{ x: 5, y: 5 }, { x: 5, y: 4 }] })
    const step = escapeStep({ kind: 'acting', shipId: 'p1', line: 0 }, findShip(sailed, 'p1'))
    expect(step).toEqual({ next: { kind: 'steering', shipId: 'p1' }, undoSail: true })
    expect(escapeStep({ kind: 'acting', shipId: 'p1', line: 0 }, ship)).toEqual({ next: { kind: 'steering', shipId: 'p1' }, undoSail: false })
  })

  it('lets go of a ship being steered, and does nothing with nobody picked', () => {
    expect(escapeStep({ kind: 'steering', shipId: 'p1' }, ship)).toEqual({ next: { kind: 'idle', viewing: null }, undoSail: false })
    expect(escapeStep({ kind: 'idle', viewing: null }, undefined)).toBeNull()
  })
})

describe('Tab between your ships', () => {
  it('goes to the next (or previous) ship with something left, wrapping round', () => {
    expect(nextShipToOrder(battle, null, 1)?.id).toBe('p1')
    expect(nextShipToOrder(battle, 'p1', 1)?.id).toBe('p2')
    expect(nextShipToOrder(battle, 'p2', 1)?.id).toBe('p1')
    expect(nextShipToOrder(battle, 'p1', -1)?.id).toBe('p2')
  })

  it('skips ships that are done, and finds none when all are', () => {
    const finished = runNavalCommand(battle, { kind: 'finishShip', shipId: 'p2' })
    expect(nextShipToOrder(finished, 'p1', 1)?.id).toBe('p1')
    const allDone = runNavalCommand(finished, { kind: 'finishShip', shipId: 'p1' })
    expect(nextShipToOrder(allDone, null, 1)).toBeUndefined()
  })
})

describe('shipIdOf', () => {
  it('is the picked ship’s id, or null with nobody picked', () => {
    expect(shipIdOf({ kind: 'acting', shipId: 'p1', line: 0 })).toBe('p1')
    expect(shipIdOf({ kind: 'idle', viewing: 'e1' })).toBeNull()
  })
})
