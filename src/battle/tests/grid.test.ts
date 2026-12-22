import { describe, expect, it } from 'vitest'
import { distance, isInside, isWall, neighbors, sameTile, tileKey } from '../grid'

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
