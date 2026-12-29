import { describe, expect, it } from 'vitest'
import { makeTestBattle, makeTestShip } from '../../../naval/tests/testNaval'
import type { NavalEvent } from '../../../naval/events'
import { shouldAutoEndTurn } from '../autoEndTurn'

const enemy = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 15, y: 0 } })
const waited = makeTestShip({ id: 'p1', tile: { x: 1, y: 1 }, done: true })
const fresh = makeTestShip({ id: 'p2', tile: { x: 5, y: 5 } })
const allDone = makeTestBattle([waited, enemy])
const event = { kind: 'log' } as unknown as NavalEvent

describe('shouldAutoEndTurn', () => {
  it('ends the turn once every ship is done, the playback is over and you gave an order this turn', () => {
    expect(shouldAutoEndTurn({ battle: allDone, playing: [], orderedThisTurn: true })).toBe(true)
  })

  it('waits for the last playback to finish', () => {
    expect(shouldAutoEndTurn({ battle: allDone, playing: [event], orderedThisTurn: true })).toBe(false)
  })

  it('waits while any ship can still do something', () => {
    const battle = makeTestBattle([waited, fresh, enemy])
    expect(shouldAutoEndTurn({ battle, playing: [], orderedThisTurn: true })).toBe(false)
  })

  it("doesn't end a turn you haven't given an order in yet (so a fleet with nothing to do doesn't skip turn after turn)", () => {
    expect(shouldAutoEndTurn({ battle: allDone, playing: [], orderedThisTurn: false })).toBe(false)
  })
})
