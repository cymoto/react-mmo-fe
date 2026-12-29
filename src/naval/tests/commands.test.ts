import { describe, expect, it } from 'vitest'
import { runNavalCommand } from '../commands'
import { findShip } from '../navalBattle'
import { hasAnythingLeft, shipOptions } from '../shipOptions'
import { makeTestBattle, makeTestShip } from './testNaval'

const player = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up' })
const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 5 } })

describe('naval commands', () => {
  it('roll the battle’s own dice and move its seed on', () => {
    const battle = makeTestBattle([player, enemy])
    const next = runNavalCommand(battle, { kind: 'broadside', shipId: 'p1', side: 'port', targetId: 'e1' })
    expect(next.seed).not.toBe(battle.seed)
    expect(next.events).toHaveLength(1)
  })

  it('clear the last command’s events', () => {
    const fired = runNavalCommand(makeTestBattle([player, enemy]), { kind: 'broadside', shipId: 'p1', side: 'port', targetId: 'e1' })
    // Firing doesn't stop a ship sailing on afterwards.
    const moved = runNavalCommand(fired, {
      kind: 'move',
      shipId: 'p1',
      path: [{ x: 5, y: 5 }, { x: 5, y: 4 }, { x: 5, y: 3 }],
    })
    // Only the sail is left to play back: the broadside's event went with the last command.
    expect(moved.events.map((event) => event.kind)).toEqual(['sail'])
    expect(findShip(moved, 'p1')?.tile).toEqual({ x: 5, y: 3 })
  })
})

describe('the done order', () => {
  it('ends that ship’s turn, leaving it nothing to do', () => {
    const battle = makeTestBattle([player, enemy])
    const finished = runNavalCommand(battle, { kind: 'finishShip', shipId: 'p1' })
    expect(findShip(finished, 'p1')?.done).toBe(true)
    expect(hasAnythingLeft(shipOptions(finished, findShip(finished, 'p1')!))).toBe(false)
    // A second time changes nothing.
    expect(runNavalCommand(finished, { kind: 'finishShip', shipId: 'p1' })).toBe(finished)
  })
})

describe('naval command edge cases', () => {
  it('hand back the very same battle (seed and all) for an order that does nothing, or one for an enemy ship', () => {
    const battle = makeTestBattle([player, enemy])
    expect(runNavalCommand(battle, { kind: 'broadside', shipId: 'e1', side: 'port', targetId: 'p1' })).toBe(battle)
    expect(runNavalCommand(battle, { kind: 'move', shipId: 'p1', path: [{ x: 5, y: 5 }, { x: 5, y: 6 }] })).toBe(battle)
    expect(runNavalCommand(battle, { kind: 'rifles', shipId: 'nobody', targetId: 'e1' })).toBe(battle)
  })
})
