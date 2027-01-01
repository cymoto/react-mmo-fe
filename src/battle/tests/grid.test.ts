import { describe, expect, it } from 'vitest'
import { distance, everyTile, squareAround, hasLineOfSight, isBlocked, isInside, isRampart, isWall, neighbors, sameTile, tileKey, type BattleMap } from '../grid'

const map = { cols: 8, rows: 6, walls: [{ x: 3, y: 1 }], lakes: [], forests: [] }

describe('grid', () => {
  it('names a tile by its x and y', () => {
    expect(tileKey({ x: 2, y: 5 })).toBe('2,5')
  })

  it('tells when two tiles are the same', () => {
    expect(sameTile({ x: 1, y: 2 }, { x: 1, y: 2 })).toBe(true)
    expect(sameTile({ x: 1, y: 2 }, { x: 2, y: 1 })).toBe(false)
  })

  it('counts steps between tiles without going diagonally', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 2 })).toBe(5)
  })

  it('knows which tiles are on the map', () => {
    expect(isInside(map, { x: 7, y: 5 })).toBe(true)
    expect(isInside(map, { x: 8, y: 0 })).toBe(false)
    expect(isInside(map, { x: 0, y: -1 })).toBe(false)
  })

  it('knows where the walls are', () => {
    expect(isWall(map, { x: 3, y: 1 })).toBe(true)
    expect(isWall(map, { x: 3, y: 2 })).toBe(false)
  })

  it('lists the four tiles next to a tile that are on the map', () => {
    expect(neighbors(map, { x: 0, y: 0 })).toEqual([
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ])
  })
})

describe('village walls (ramparts)', () => {
  const map: BattleMap = { cols: 5, rows: 3, walls: [], lakes: [], forests: [], ramparts: [{ x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 2 }] }

  it('nobody can walk onto a wall', () => {
    expect(isRampart(map, { x: 2, y: 1 })).toBe(true)
    expect(isBlocked(map, { x: 2, y: 1 })).toBe(true)
    expect(isBlocked(map, { x: 1, y: 1 })).toBe(false)
  })

  it('shots and spells fly over it, like over a lake', () => {
    expect(hasLineOfSight(map, { x: 0, y: 1 }, { x: 4, y: 1 })).toBe(true)
  })

  it("isn't a mountain", () => {
    expect(isWall(map, { x: 2, y: 1 })).toBe(false)
  })

  it('a map without any (every quest battle) has none', () => {
    expect(isRampart({ cols: 5, rows: 3, walls: [], lakes: [], forests: [] }, { x: 2, y: 1 })).toBe(false)
  })
})

describe('everyTile', () => {
  it('lists every tile on the map once, row by row from the top, left to right in each row', () => {
    expect(everyTile({ cols: 3, rows: 2, walls: [], lakes: [], forests: [] })).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ])
  })

  it('includes mountains and lakes too (it is every tile, not every open one)', () => {
    expect(everyTile(map)).toHaveLength(map.cols * map.rows)
  })
})

describe('squareAround', () => {
  it('is the size x size square centred on a tile, row by row', () => {
    expect(squareAround(map, { x: 2, y: 2 }, 3)).toEqual([
      { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
      { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 3, y: 2 },
      { x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 },
    ])
  })

  it('leaves out the parts off the map', () => {
    expect(squareAround(map, { x: 0, y: 0 }, 3)).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }])
  })

  it('is just the tile itself for a size of 1', () => {
    expect(squareAround(map, { x: 4, y: 4 }, 1)).toEqual([{ x: 4, y: 4 }])
  })
})
