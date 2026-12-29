import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { edgeRing, innerTiles, shuffled, spreadAlong, tilesNearestTo } from '../mapTiles'
import { sameTile, tileKey, type BattleMap } from '../../grid'

const small: BattleMap = { cols: 3, rows: 3, walls: [], lakes: [], forests: [] }
const keys = (tiles: { x: number; y: number }[]) => tiles.map(tileKey)

describe('innerTiles and edgeRing', () => {
  it('innerTiles leaves out the edge', () => {
    expect(keys(innerTiles(small))).toEqual(['1,1'])
  })

  it('edgeRing goes clockwise round the edge from the top-left corner, each tile once', () => {
    expect(keys(edgeRing(small))).toEqual(['0,0', '1,0', '2,0', '2,1', '2,2', '1,2', '0,2', '0,1'])
  })
})

describe('tilesNearestTo', () => {
  it('sorts by steps from the centre (row by row on a tie) and leaves the centre out', () => {
    const tiles = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 0, y: 1 }]
    expect(keys(tilesNearestTo(tiles, { x: 1, y: 1 }))).toEqual(['1,0', '2,1', '0,1', '0,0'])
  })
})

describe('spreadAlong', () => {
  it('spreads the tiles evenly round the ring', () => {
    const ring = edgeRing({ ...small, cols: 5, rows: 5 })
    const spread = spreadAlong(ring, 4, new SeededDice(1))
    expect(spread).toHaveLength(4)
    const places = spread.map((tile) => ring.findIndex((other) => sameTile(other, tile)))
    // 16 tiles round the ring, 4 picked: each one 4 places on from the one before.
    for (let index = 1; index < places.length; index++) expect(places[index] - places[index - 1]).toBe(4)
  })

  it('never gives more tiles than the ring has, and none for an empty ring or a count of 0', () => {
    expect(spreadAlong(edgeRing(small), 20, new SeededDice(1))).toHaveLength(8)
    expect(spreadAlong([], 3, new SeededDice(1))).toEqual([])
    expect(spreadAlong(edgeRing(small), 0, new SeededDice(1))).toEqual([])
  })
})

describe('shuffled', () => {
  it('keeps every item, leaves the list passed in alone, and is the same for the same dice', () => {
    const items = [1, 2, 3, 4, 5, 6]
    const once = shuffled(items, new SeededDice(9))
    expect([...once].sort()).toEqual(items)
    expect(items).toEqual([1, 2, 3, 4, 5, 6])
    expect(shuffled(items, new SeededDice(9))).toEqual(once)
  })
})
