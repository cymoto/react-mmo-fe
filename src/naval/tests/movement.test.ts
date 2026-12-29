import { describe, expect, it } from 'vitest'
import { SHIP_KINDS } from '../../config/port'
import { distance, tileKey, type Tile } from '../../battle/grid'
import { canExtendPath, courses, facingOfPath, isLegalPath, moveShip, nextShipArrow, reachableTiles, shipReachable } from '../movement'
import { findShip } from '../navalBattle'
import { makeTestBattle, makeTestShip } from './testNaval'

const ship = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, facing: 'right', kind: 'escort' })
/** The test ship's moves a turn (an Escort's). */
const escortMove = SHIP_KINDS.escort.move

/** A path from a list of [x, y] pairs, to keep the tests short. */
const pathOf = (...points: [number, number][]): Tile[] => {
  return points.map(([x, y]) => ({ x, y }))
}

describe('sailing', () => {
  it(`reaches tiles up to ${escortMove} steps away, never its own tile`, () => {
    const tiles = reachableTiles(makeTestBattle([ship]), ship)
    expect(tiles.length).toBeGreaterThan(0)
    for (const tile of tiles) {
      expect(distance(tile, ship.tile)).toBeLessThanOrEqual(escortMove)
      expect(tile).not.toEqual(ship.tile)
    }
    expect(tiles).toContainEqual({ x: 9, y: 5 })
    expect(tiles).not.toContainEqual({ x: 10, y: 5 })
  })

  it('sails along the path and faces the way of its last step', () => {
    const battle = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [6, 5], [7, 5]))
    expect(findShip(battle, 'p1')).toMatchObject({ tile: { x: 7, y: 5 }, facing: 'right', movesUsed: 2 })
    expect(battle.log.at(-1)).toBe(`${ship.name} sails to 8,6, facing right.`)
  })

  it('records the sail for the screen to play back: the path, and the way the ship faced and the side it showed before it set off', () => {
    const path = pathOf([5, 5], [6, 5], [7, 5], [7, 4])
    const battle = moveShip(makeTestBattle([ship]), 'p1', path)
    expect(battle.events).toEqual([{ kind: 'sail', shipId: 'p1', path, startFacing: 'right', startSide: 'right' }])
  })

  it('ends facing a new way when the path turns at the end', () => {
    // Right, right, then up: it ends one row up, facing up.
    const battle = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [6, 5], [7, 5], [7, 4]))
    expect(findShip(battle, 'p1')).toMatchObject({ tile: { x: 7, y: 4 }, facing: 'up' })
  })

  it("can't sail straight backwards (no turning in place), so turning round takes a curve", () => {
    const battle = makeTestBattle([ship])
    expect(moveShip(battle, 'p1', pathOf([5, 5], [4, 5]))).toBe(battle)
    // Down, then left: it comes round and ends facing left.
    const curved = moveShip(battle, 'p1', pathOf([5, 5], [5, 6], [4, 6]))
    expect(findShip(curved, 'p1')).toMatchObject({ tile: { x: 4, y: 6 }, facing: 'left' })
  })

  it('can’t double back partway along the path either', () => {
    const battle = makeTestBattle([ship])
    expect(moveShip(battle, 'p1', pathOf([5, 5], [6, 5], [6, 6], [6, 5]))).toBe(battle)
  })

  it("can't sail through rocks or other ships", () => {
    const blocker = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 } })
    const battle = makeTestBattle([ship, blocker], [{ x: 5, y: 4 }, { x: 5, y: 6 }])
    // Every way out (right, up, down) is blocked and it can't reverse.
    expect(reachableTiles(battle, ship)).toEqual([])
    expect(moveShip(battle, 'p1', pathOf([5, 5], [6, 5]))).toBe(battle)
  })

  it(`can sail more than once a turn, until its ${escortMove} moves are used up`, () => {
    const once = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [6, 5], [7, 5]))
    const twice = moveShip(once, 'p1', pathOf([7, 5], [8, 5]))
    expect(findShip(twice, 'p1')).toMatchObject({ tile: { x: 8, y: 5 }, movesUsed: 3 })
    // One move left: two more steps is too many, one is fine.
    expect(moveShip(twice, 'p1', pathOf([8, 5], [9, 5], [10, 5]))).toBe(twice)
    const spent = moveShip(twice, 'p1', pathOf([8, 5], [8, 4]))
    expect(findShip(spent, 'p1')).toMatchObject({ tile: { x: 8, y: 4 }, facing: 'up', movesUsed: escortMove })
    expect(reachableTiles(spent, findShip(spent, 'p1')!)).toEqual([])
  })

  it('sails on from the way it faces after a stop, so it still can’t reverse', () => {
    const once = moveShip(makeTestBattle([ship]), 'p1', pathOf([5, 5], [6, 5]))
    expect(moveShip(once, 'p1', pathOf([6, 5], [5, 5]))).toBe(once)
  })

  it('only reaches as far as its moves left', () => {
    const tired = { ...ship, movesUsed: escortMove - 1 }
    const tiles = reachableTiles(makeTestBattle([tired]), tired)
    expect(tiles).toEqual(expect.arrayContaining([{ x: 6, y: 5 }, { x: 5, y: 4 }, { x: 5, y: 6 }]))
    expect(tiles).toHaveLength(3)
  })

  it('can still sail after firing (firing no longer ends its sailing)', () => {
    const fired = { ...ship, firedPort: true, firedStarboard: true, riflesFired: true }
    expect(reachableTiles(makeTestBattle([fired]), fired).length).toBeGreaterThan(0)
  })

  it('treats a ship with no moves count (an older saved battle) as not having sailed yet', () => {
    const old = { ...ship, movesUsed: undefined }
    expect(reachableTiles(makeTestBattle([old]), old)).toContainEqual({ x: 9, y: 5 })
  })

  it('ignores a path that is too long, jumps a tile, or does not start at the ship', () => {
    const battle = makeTestBattle([ship])
    expect(moveShip(battle, 'p1', pathOf([5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5]))).toBe(battle)
    expect(moveShip(battle, 'p1', pathOf([5, 5], [7, 5]))).toBe(battle)
    expect(moveShip(battle, 'p1', pathOf([6, 5], [7, 5]))).toBe(battle)
  })
})

describe('sailing paths', () => {
  const battle = makeTestBattle([ship])

  it('faces the way of the last step, or the way it already faces when the path has no steps', () => {
    expect(facingOfPath(ship, pathOf([5, 5], [5, 4], [4, 4]))).toBe('left')
    expect(facingOfPath(ship, pathOf([5, 5]))).toBe('right')
  })

  it('maps every tile it can reach (and its own) to a shortest legal path from the ship', () => {
    const reach = shipReachable(battle, ship)
    expect(reach.get(tileKey(ship.tile))).toEqual([ship.tile])
    expect(reach.get('7,5')).toEqual(pathOf([5, 5], [6, 5], [7, 5]))
    // Straight behind takes a curve: 3 steps (for example down, left, up) to get one tile back.
    const behind = reach.get('4,5')!
    expect(behind).toHaveLength(4)
    expect(isLegalPath(battle, ship, behind)).toBe(true)
    for (const tile of reachableTiles(battle, ship)) expect(isLegalPath(battle, ship, reach.get(tileKey(tile))!)).toBe(true)
  })

  it('maps nothing when the ship can’t sail', () => {
    expect(shipReachable(battle, { ...ship, movesUsed: escortMove }).size).toBe(0)
  })

  it('extends a path only by a legal next step', () => {
    const path = pathOf([5, 5], [6, 5])
    expect(canExtendPath(battle, ship, path, { x: 7, y: 5 })).toBe(true)
    expect(canExtendPath(battle, ship, path, { x: 6, y: 4 })).toBe(true)
    // Straight back the way it's going.
    expect(canExtendPath(battle, ship, path, { x: 5, y: 5 })).toBe(false)
    // Not touching the tip.
    expect(canExtendPath(battle, ship, path, { x: 8, y: 5 })).toBe(false)
    // Onto a rock, or past the move limit.
    expect(canExtendPath(makeTestBattle([ship], [{ x: 7, y: 5 }]), ship, path, { x: 7, y: 5 })).toBe(false)
    expect(canExtendPath(battle, ship, pathOf([5, 5], [6, 5], [7, 5], [8, 5], [9, 5]), { x: 10, y: 5 })).toBe(false)
  })

  it('says a path is legal only if it starts at the ship, has 1 to escortMove legal steps, and doesn’t end where it started', () => {
    expect(isLegalPath(battle, ship, pathOf([5, 5], [6, 5]))).toBe(true)
    expect(isLegalPath(battle, ship, pathOf([5, 5]))).toBe(false)
    expect(isLegalPath(battle, ship, [])).toBe(false)
    // Round in a square, back to where it started: that's staying put.
    expect(isLegalPath(battle, ship, pathOf([5, 5], [6, 5], [6, 4], [5, 4], [5, 5]))).toBe(false)
  })
})

describe('the ship’s gold arrow', () => {
  const battle = makeTestBattle([ship])
  const start = [ship.tile]

  it('grows one tile at a time as the mouse moves along', () => {
    const one = nextShipArrow(battle, ship, start, { x: 5, y: 4 })
    expect(one).toEqual(pathOf([5, 5], [5, 4]))
    expect(nextShipArrow(battle, ship, one, { x: 4, y: 4 })).toEqual(pathOf([5, 5], [5, 4], [4, 4]))
  })

  it('shrinks back when the mouse goes back over it', () => {
    const path = pathOf([5, 5], [6, 5], [7, 5])
    expect(nextShipArrow(battle, ship, path, { x: 6, y: 5 })).toEqual(pathOf([5, 5], [6, 5]))
    expect(nextShipArrow(battle, ship, path, ship.tile)).toEqual(start)
  })

  it('won’t grow straight backwards: it takes a legal route there instead', () => {
    // Facing right, the mouse moves to the tile behind the ship.
    const arrow = nextShipArrow(battle, ship, start, { x: 4, y: 5 })
    expect(arrow).toHaveLength(4)
    expect(arrow.at(-1)).toEqual({ x: 4, y: 5 })
    expect(isLegalPath(battle, ship, arrow)).toBe(true)
  })

  it('stays as it is, never snapping back to a straight line, when the mouse jumps somewhere the moves left can’t reach from the tip', () => {
    const full = pathOf([5, 5], [5, 4], [6, 4], [6, 3], [7, 3])
    expect(nextShipArrow(battle, ship, full, { x: 7, y: 4 })).toBe(full)
    const two = pathOf([5, 5], [5, 4], [5, 3])
    expect(nextShipArrow(battle, ship, two, { x: 8, y: 5 })).toBe(two)
  })

  it('fills a gap (the mouse jumped past a tile) with the shortest legal way on from the tip, not from the ship', () => {
    // It went down a tile, then the mouse cut across to the tile straight ahead of the ship.
    const down = pathOf([5, 5], [5, 6])
    const arrow = nextShipArrow(battle, ship, down, { x: 6, y: 5 })
    expect(arrow).toEqual(pathOf([5, 5], [5, 6], [6, 6], [6, 5]))
    // So it ends straight ahead of where it was, but facing up.
    expect(facingOfPath(ship, arrow)).toBe('up')
  })

  it('follows the mouse round a loop, tile by tile', () => {
    let arrow = start
    for (const tile of pathOf([5, 4], [6, 4], [6, 5])) arrow = nextShipArrow(battle, ship, arrow, tile)
    expect(arrow).toEqual(pathOf([5, 5], [5, 4], [6, 4], [6, 5]))
    expect(facingOfPath(ship, arrow)).toBe('down')
  })

  it('never fills a gap back over its own tiles', () => {
    let arrow = start
    for (const tile of pathOf([5, 4], [4, 4])) arrow = nextShipArrow(battle, ship, arrow, tile)
    const filled = nextShipArrow(battle, ship, arrow, { x: 4, y: 6 })
    expect(new Set(filled.map(tileKey)).size).toBe(filled.length)
    expect(isLegalPath(battle, ship, filled)).toBe(true)
  })

  it('is only as long as the moves left', () => {
    const tired = { ...ship, movesUsed: escortMove - 2 }
    const tiredBattle = makeTestBattle([tired])
    const two = nextShipArrow(tiredBattle, tired, start, { x: 7, y: 5 })
    expect(two).toEqual(pathOf([5, 5], [6, 5], [7, 5]))
    expect(nextShipArrow(tiredBattle, tired, two, { x: 8, y: 5 })).toBe(two)
  })

  it('leaves the arrow alone when the mouse is on its tip', () => {
    const path = pathOf([5, 5], [6, 5])
    expect(nextShipArrow(battle, ship, path, { x: 6, y: 5 })).toEqual(path)
  })

  it('stays put over a tile out of reach', () => {
    expect(nextShipArrow(battle, ship, start, { x: 15, y: 5 })).toBe(start)
  })

  it('sails along whatever the arrow shows and ends facing its last step', () => {
    let arrow = start
    for (const tile of pathOf([6, 5], [6, 6], [5, 6])) arrow = nextShipArrow(battle, ship, arrow, tile)
    const sailed = moveShip(battle, 'p1', arrow)
    expect(findShip(sailed, 'p1')).toMatchObject({ tile: { x: 5, y: 6 }, facing: 'left' })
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
    expect(moveShip(battle, 'nobody', pathOf([5, 5], [6, 5]))).toBe(battle)
  })

  it('every course carries a legal path that ends on its tile, facing its way', () => {
    const battle = makeTestBattle([ship])
    for (const course of courses(battle, ship)) {
      expect(isLegalPath(battle, ship, course.path)).toBe(true)
      expect(course.path.at(-1)).toEqual(course.tile)
      expect(facingOfPath(ship, course.path)).toBe(course.facing)
      expect(course.path).toHaveLength(course.steps + 1)
    }
  })
})

describe('the beach and the crew', () => {
  it('never sails onto the beach wall down the far-left column', () => {
    const nearWall = makeTestShip({ id: 'p1', tile: { x: 1, y: 5 }, facing: 'up' })
    const battle = { ...makeTestBattle([nearWall]), sea: { cols: 16, rows: 10, rocks: [], beach: true } }
    expect(canExtendPath(battle, nearWall, [nearWall.tile], { x: 0, y: 5 })).toBe(false)
    expect(reachableTiles(battle, nearWall).some((tile) => tile.x === 0)).toBe(false)
  })

  it('can sail into the far-left column when the sea has no beach', () => {
    const nearEdge = makeTestShip({ id: 'p1', tile: { x: 1, y: 5 }, facing: 'up' })
    expect(canExtendPath(makeTestBattle([nearEdge]), nearEdge, [nearEdge.tile], { x: 0, y: 5 })).toBe(true)
  })

  it('can’t sail with no sailors aboard', () => {
    const noCrew = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, crew: 0 })
    expect(reachableTiles(makeTestBattle([noCrew]), noCrew)).toEqual([])
  })

  it('never moves a wall cannon', () => {
    const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 5 }, facing: 'up', crew: 0, riflemen: 0 })
    expect(reachableTiles(makeTestBattle([wall]), wall)).toEqual([])
  })

  it('sails as far as its kind allows: a Skiff further than a Ship of the Line', () => {
    const skiff = makeTestShip({ id: 'p1', kind: 'skiff', tile: { x: 5, y: 5 } })
    const slow = makeTestShip({ id: 'p1', kind: 'ship-of-the-line', tile: { x: 5, y: 5 } })
    const farthest = (tiles: Tile[], from: Tile) => Math.max(...tiles.map((tile) => distance(tile, from)))
    expect(farthest(reachableTiles(makeTestBattle([skiff]), skiff), skiff.tile)).toBe(SHIP_KINDS.skiff.move)
    expect(farthest(reachableTiles(makeTestBattle([slow]), slow), slow.tile)).toBe(SHIP_KINDS['ship-of-the-line'].move)
  })
})

// The screen glides a ship along its sail event's path, so a bad path must never get that far.
// (The ship glide once crashed the page on a path read at index -1.)
describe('sailing with odd paths', () => {
  const battle = makeTestBattle([ship])

  it('ignores an empty path, a path of just the ship tile, or a path that does not start on the ship', () => {
    expect(moveShip(battle, 'p1', [])).toBe(battle)
    expect(moveShip(battle, 'p1', pathOf([5, 5]))).toBe(battle)
    expect(moveShip(battle, 'p1', pathOf([6, 5], [7, 5]))).toBe(battle)
  })

  it('ignores a ship that is gone', () => {
    expect(moveShip(battle, 'nobody', pathOf([5, 5], [6, 5]))).toBe(battle)
  })

  it('every sail event it adds has at least two tiles, the first on the ship', () => {
    const sailed = moveShip(battle, 'p1', pathOf([5, 5], [6, 5]))
    const sail = sailed.events.find((event) => event.kind === 'sail')
    expect(sail && 'path' in sail ? sail.path.length : 0).toBeGreaterThanOrEqual(2)
    expect(sail && 'path' in sail ? sail.path[0] : null).toEqual(ship.tile)
  })

  it('keeps its own facing for a path with no steps', () => {
    expect(facingOfPath(ship, [])).toBe(ship.facing)
    expect(facingOfPath(ship, pathOf([5, 5]))).toBe(ship.facing)
  })

  it('gives back the arrow unchanged when the mouse is off it and out of reach, even an empty arrow', () => {
    expect(nextShipArrow(battle, ship, [], { x: 0, y: 0 })).toEqual([])
    expect(isLegalPath(battle, ship, [])).toBe(false)
    expect(canExtendPath(battle, ship, [], { x: 6, y: 5 })).toBe(false)
  })
})
