import { describe, expect, it } from 'vitest'
import { SHIP_MOVE } from '../../config/naval'
import { distance } from '../../battle/grid'
import { facingsAt, moveShip, reachableTiles } from '../movement'
import { findShip } from '../navalBattle'
import { makeTestBattle, makeTestShip } from './testNaval'

const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'right' })

describe('sailing', () => {
  it(`reaches tiles up to ${SHIP_MOVE} steps away, never its own tile`, () => {
    const tiles = reachableTiles(makeTestBattle([ship]), ship)
    expect(tiles.length).toBeGreaterThan(0)
    for (const tile of tiles) {
      expect(distance(tile, ship.tile)).toBeLessThanOrEqual(SHIP_MOVE)
      expect(tile).not.toEqual(ship.tile)
    }
    expect(tiles).toContainEqual({ x: 9, y: 5 })
    expect(tiles).not.toContainEqual({ x: 10, y: 5 })
  })

  it('faces the way of its last step', () => {
    const battle = moveShip(makeTestBattle([ship]), 'p1', { x: 7, y: 5 }, 'right')
    expect(findShip(battle, 'p1')).toMatchObject({ tile: { x: 7, y: 5 }, facing: 'right', hasMoved: true })
  })

  it('can end facing a new way when the course turns', () => {
    // Right, right, then up: it ends one row up, facing up.
    expect(facingsAt(makeTestBattle([ship]), ship, { x: 7, y: 4 })).toContain('up')
    const battle = moveShip(makeTestBattle([ship]), 'p1', { x: 7, y: 4 }, 'up')
    expect(findShip(battle, 'p1')?.facing).toBe('up')
  })

  it("can't sail straight backwards (no turning in place), so turning round takes a curve", () => {
    // Straight back to the left is not allowed: nothing reaches (4,5) facing left...
    expect(facingsAt(makeTestBattle([ship]), ship, { x: 4, y: 5 })).not.toContain('left')
    // ...but it can come round: down, then left reaches (4,6) facing left.
    expect(facingsAt(makeTestBattle([ship]), ship, { x: 4, y: 6 })).toContain('left')
  })

  it("can't sail through rocks or other ships", () => {
    const blocker = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 } })
    const battle = makeTestBattle([ship, blocker], [{ x: 5, y: 4 }, { x: 5, y: 6 }])
    // Every way out (right, up, down) is blocked and it can't reverse.
    expect(reachableTiles(battle, ship)).toEqual([])
  })

  it('moves once per turn, and not after acting', () => {
    const moved = moveShip(makeTestBattle([ship]), 'p1', { x: 7, y: 5 }, 'right')
    expect(moveShip(moved, 'p1', { x: 8, y: 5 }, 'right')).toBe(moved)
    const acted = makeTestBattle([{ ...ship, hasActed: true }])
    expect(reachableTiles(acted, acted.ships[0])).toEqual([])
  })

  it('ignores a move to a tile or facing it cannot reach', () => {
    const battle = makeTestBattle([ship])
    expect(moveShip(battle, 'p1', { x: 15, y: 5 }, 'right')).toBe(battle)
    expect(moveShip(battle, 'p1', { x: 7, y: 5 }, 'left')).toBe(battle)
  })
})

describe('sailing edge cases', () => {
  it('never sails off the edge of the sea', () => {
    const corner = makeTestShip({ id: 'p1', tile: { x: 0, y: 0 }, facing: 'up' })
    const tiles = reachableTiles(makeTestBattle([corner]), corner)
    expect(tiles.length).toBeGreaterThan(0)
    expect(tiles.every((tile) => tile.x >= 0 && tile.y >= 0 && tile.x < 16 && tile.y < 10)).toBe(true)
  })

  it('can’t sail at all when boxed in by rocks', () => {
    const boxed = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'right' })
    const rocks = [{ x: 6, y: 5 }, { x: 5, y: 4 }, { x: 5, y: 6 }]
    expect(reachableTiles(makeTestBattle([boxed], rocks), boxed)).toEqual([])
  })

  it('can’t sail once the battle is over, or when it is done for the turn', () => {
    expect(reachableTiles({ ...makeTestBattle([ship]), result: 'won' }, ship)).toEqual([])
    const done = { ...ship, done: true }
    expect(reachableTiles(makeTestBattle([done]), done)).toEqual([])
  })

  it('ignores a move for a ship that is not there', () => {
    const battle = makeTestBattle([ship])
    expect(moveShip(battle, 'nobody', { x: 6, y: 5 }, 'right')).toBe(battle)
  })
})
