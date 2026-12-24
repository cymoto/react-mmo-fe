import { describe, expect, it } from 'vitest'
import { SHIP_MOVE } from '../../config/naval'
import { hasAnythingLeft, shipOptions } from '../shipOptions'
import { makeTestBattle, makeTestShip } from './testNaval'

describe('what a ship can do now', () => {
  const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'up', riflemen: 4 })
  const beside = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 4, y: 5 }, riflemen: 2 })
  const farEast = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 9, y: 5 } })

  it('lists the targets for each broadside, the rifles and boarding', () => {
    const options = shipOptions(makeTestBattle([ship, beside, farEast]), ship)
    expect(options.canMove).toBe(true)
    expect(options.port.map((target) => target.id)).toEqual(['e1'])
    expect(options.starboard.map((target) => target.id)).toEqual(['e2'])
    expect(options.rifles.map((target) => target.id)).toEqual(['e1'])
    expect(options.board).toEqual([{ ship: beside, chance: expect.closeTo(0.7) }])
  })

  it('lists nothing for a ship that is done', () => {
    const done = { ...ship, done: true }
    const options = shipOptions(makeTestBattle([done, beside, farEast]), done)
    expect(options).toEqual({ canMove: false, port: [], starboard: [], rifles: [], board: [] })
  })
})

describe('hasAnythingLeft', () => {
  it('is true while the ship can sail or has any target, false when it has neither', () => {
    const lonely = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 } })
    const far = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 15, y: 0 } })
    expect(hasAnythingLeft(shipOptions(makeTestBattle([lonely, far]), lonely))).toBe(true)
    const sailed = { ...lonely, movesUsed: SHIP_MOVE }
    expect(hasAnythingLeft(shipOptions(makeTestBattle([sailed, far]), sailed))).toBe(false)
  })
})
