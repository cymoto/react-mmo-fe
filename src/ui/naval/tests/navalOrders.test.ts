import { describe, expect, it } from 'vitest'
import { shipOptions } from '../../../naval/shipOptions'
import { makeTestBattle, makeTestShip } from '../../../naval/tests/testNaval'
import { arrowAfterKey, arrowStartingOn, orderCommand, sailCommand, seaCursorStep, targetsFor } from '../navalOrders'

const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up', riflemen: 4 })
const beside = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 5 }, riflemen: 2 })
const battle = makeTestBattle([ship, beside])

describe('arrowStartingOn', () => {
  it('keeps an arrow that starts on the ship', () => {
    const arrow = [ship.tile, { x: 5, y: 4 }]
    expect(arrowStartingOn(arrow, ship)).toBe(arrow)
  })

  it('starts a fresh arrow on the ship when there is none, or it starts somewhere else', () => {
    expect(arrowStartingOn([], ship)).toEqual([ship.tile])
    expect(arrowStartingOn([{ x: 0, y: 0 }], ship)).toEqual([ship.tile])
  })
})

describe('sailCommand', () => {
  it('sails along a course to a tile the ship can reach', () => {
    const command = sailCommand(battle, ship, [], { x: 5, y: 4 })
    expect(command).toMatchObject({ kind: 'move', shipId: 'p1' })
    expect(command?.kind === 'move' && command.path[command.path.length - 1]).toEqual({ x: 5, y: 4 })
  })

  it('is null for the tile the ship is on, or one it cannot reach', () => {
    expect(sailCommand(battle, ship, [], ship.tile)).toBeNull()
    expect(sailCommand(battle, ship, [], { x: 15, y: 0 })).toBeNull()
  })
})

describe('orderCommand', () => {
  it('builds rifles, boarding and broadside commands', () => {
    expect(orderCommand(ship, 'rifles', beside)).toEqual({ kind: 'rifles', shipId: 'p1', targetId: 'e1' })
    expect(orderCommand(ship, 'board', beside)).toEqual({ kind: 'board', shipId: 'p1', targetId: 'e1' })
    expect(orderCommand(ship, 'port', beside)).toEqual({ kind: 'broadside', shipId: 'p1', side: 'port', targetId: 'e1' })
  })
})

describe('targetsFor', () => {
  it('lists the ships an order can be used on, boarding ones included', () => {
    const options = shipOptions(battle, ship)
    expect(targetsFor(options, 'port')).toEqual([beside])
    expect(targetsFor(options, 'board')).toEqual([beside])
    expect(targetsFor(options, 'starboard')).toEqual([])
  })
})

describe('seaCursorStep', () => {
  it('moves the keyboard cursor a tile, stopping at the edges of the sea', () => {
    expect(seaCursorStep(battle.sea, { x: 5, y: 5 }, 'right')).toEqual({ x: 6, y: 5 })
    expect(seaCursorStep(battle.sea, { x: 0, y: 0 }, 'up')).toEqual({ x: 0, y: 0 })
    expect(seaCursorStep(battle.sea, { x: 15, y: 9 }, 'right')).toEqual({ x: 15, y: 9 })
  })
})

describe('arrowAfterKey', () => {
  it('grows the arrow a tile the way the key points, and shrinks it going back', () => {
    const grown = arrowAfterKey(battle, ship, [], 'up')
    expect(grown).toEqual([ship.tile, { x: 5, y: 4 }])
    expect(arrowAfterKey(battle, ship, grown, 'down')).toEqual([ship.tile])
  })

  it('stays put on a step the ship can’t take (onto another ship)', () => {
    expect(arrowAfterKey(battle, ship, [], 'left')).toEqual([ship.tile])
  })
})
