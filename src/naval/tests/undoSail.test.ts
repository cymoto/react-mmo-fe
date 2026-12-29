import { describe, expect, it } from 'vitest'
import { runNavalCommand } from '../commands'
import { findShip } from '../navalBattle'
import { canUndoSail } from '../undoSail'
import { makeTestBattle, makeTestShip } from './testNaval'

const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up' })
const other = makeTestShip({ id: 'p2', tile: { x: 10, y: 5 }, facing: 'up' })
const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 3 } })
const battle = makeTestBattle([player, other, enemy])

/** Sails p1 two tiles up, to 5,3. */
const sailUp = { kind: 'move' as const, shipId: 'p1', path: [{ x: 5, y: 5 }, { x: 5, y: 4 }, { x: 5, y: 3 }] }

describe('undoing a sail', () => {
  it('puts the ship back where it was, facing the same way, with its moves back', () => {
    const sailed = runNavalCommand(battle, sailUp)
    expect(canUndoSail(findShip(sailed, 'p1')!)).toBe(true)
    const undone = runNavalCommand(sailed, { kind: 'undoSail', shipId: 'p1' })
    const ship = findShip(undone, 'p1')!
    expect(ship.tile).toEqual({ x: 5, y: 5 })
    expect(ship.facing).toBe('up')
    expect(ship.movesUsed).toBe(0)
    expect(canUndoSail(ship)).toBe(false)
  })

  it('takes back two legs in a row at once, to where the first one started', () => {
    const first = runNavalCommand(battle, sailUp)
    const second = runNavalCommand(first, { kind: 'move', shipId: 'p1', path: [{ x: 5, y: 3 }, { x: 6, y: 3 }] })
    const undone = runNavalCommand(second, { kind: 'undoSail', shipId: 'p1' })
    expect(findShip(undone, 'p1')?.tile).toEqual({ x: 5, y: 5 })
    expect(findShip(undone, 'p1')?.movesUsed).toBe(0)
  })

  it('can’t be done once the ship has fired since, or another ship has sailed, or the turn ended', () => {
    const sailed = runNavalCommand(battle, sailUp)
    const fired = runNavalCommand(sailed, { kind: 'broadside', shipId: 'p1', side: 'port', targetId: 'e1' })
    expect(canUndoSail(findShip(fired, 'p1')!)).toBe(false)
    expect(runNavalCommand(fired, { kind: 'undoSail', shipId: 'p1' })).toBe(fired)

    const otherSailed = runNavalCommand(sailed, { kind: 'move', shipId: 'p2', path: [{ x: 10, y: 5 }, { x: 10, y: 4 }] })
    expect(canUndoSail(findShip(otherSailed, 'p1')!)).toBe(false)

    const ended = runNavalCommand(sailed, { kind: 'endTurn' })
    expect(findShip(ended, 'p1')?.sailedFrom ?? null).toBeNull()
  })

  it('does nothing for a ship that hasn’t sailed', () => {
    expect(runNavalCommand(battle, { kind: 'undoSail', shipId: 'p1' })).toBe(battle)
  })

  it('keeps the record when an order fails (nothing happened)', () => {
    const sailed = runNavalCommand(battle, sailUp)
    // p2 has no enemy beside its port side, so this order does nothing.
    const failed = runNavalCommand(sailed, { kind: 'broadside', shipId: 'p2', side: 'starboard', targetId: 'e1' })
    expect(failed).toBe(sailed)
    expect(canUndoSail(findShip(failed, 'p1')!)).toBe(true)
  })
})
