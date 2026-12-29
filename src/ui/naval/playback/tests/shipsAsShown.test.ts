import { describe, expect, it } from 'vitest'
import type { NavalEvent, SailEvent } from '../../../../naval/events'
import { findShip } from '../../../../naval/navalBattle'
import { makeTestBattle, makeTestShip } from '../../../../naval/tests/testNaval'
import { battleAsShown } from '../shipsAsShown'

// The rules have already sailed both ships: e1 twice (to 8,3 and then on to 8,1), e2 once (to 3,3).
const e1 = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 8, y: 1 }, facing: 'up', shownSide: 'left' })
const e2 = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 3, y: 3 }, facing: 'down' })
const battle = makeTestBattle([e1, e2])

const firstSail: SailEvent = { kind: 'sail', shipId: 'e1', path: [{ x: 10, y: 3 }, { x: 9, y: 3 }, { x: 8, y: 3 }], startFacing: 'left' }
const broadside: NavalEvent = { kind: 'broadside', shipId: 'e1', targetId: 'p1', side: 'port', from: { x: 8, y: 3 }, to: { x: 8, y: 5 }, cannons: 1, hits: 0, damage: 0, sunk: false }
const secondSail: SailEvent = { kind: 'sail', shipId: 'e1', path: [{ x: 8, y: 3 }, { x: 8, y: 2 }, { x: 8, y: 1 }], startFacing: 'left' }
const e2Sail: SailEvent = { kind: 'sail', shipId: 'e2', path: [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }], startFacing: 'down', startSide: 'right' }

describe('the ships as the board draws them during playback', () => {
  it('with nothing playing, is the battle as it is', () => {
    expect(battleAsShown(battle, [])).toBe(battle)
  })

  it('leaves out the ship that is gliding now (the glide draws it) and keeps a ship still to sail where it started', () => {
    const shown = battleAsShown(battle, [firstSail, broadside, secondSail, e2Sail])
    expect(findShip(shown, 'e1')).toBeUndefined()
    expect(findShip(shown, 'e2')).toMatchObject({ tile: { x: 3, y: 1 }, facing: 'down', shownSide: 'right' })
  })

  it('draws a ship between two legs where its next leg starts, facing the way it faced then', () => {
    const shown = battleAsShown(battle, [broadside, secondSail, e2Sail])
    expect(findShip(shown, 'e1')).toMatchObject({ tile: { x: 8, y: 3 }, facing: 'left' })
  })

  it('draws a ship with no sailing left to play where the rules put it', () => {
    const shown = battleAsShown(battle, [e2Sail])
    expect(findShip(shown, 'e1')).toEqual(e1)
  })
})

// Odd events must never leave a ship without a tile (the board would then fail to draw it).
describe('the ships as shown, with odd events', () => {
  it('keeps a ship whose next leg has no tiles on its own tile', () => {
    const emptyLeg: SailEvent = { kind: 'sail', shipId: 'e2', path: [], startFacing: 'down' }
    const shown = battleAsShown(battle, [firstSail, emptyLeg])
    expect(findShip(shown, 'e2')?.tile).toEqual(e2.tile)
  })

  it('copes with a sail for a ship that is no longer in the battle', () => {
    const ghost: SailEvent = { ...firstSail, shipId: 'gone' }
    expect(battleAsShown(battle, [ghost, e2Sail]).ships.map((ship) => ship.id)).toEqual(['e1', 'e2'])
  })
})
