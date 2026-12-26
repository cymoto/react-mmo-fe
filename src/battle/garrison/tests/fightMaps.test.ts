import { describe, expect, it } from 'vitest'
import { AMBUSH_FORESTS, CART_RING_CENTRE, GATE_ROWS, RAID_SPAWN_COLUMNS, WALL_COLUMN } from '../../../config/fights'
import { AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS } from '../../../config/fights'
import { SeededDice } from '../../../core/random'
import { ambushMap, ambushStartTiles, cartRingTiles, edgeRing, gateTiles, innerTiles, insideTiles, raidSpawnTiles, shuffled, spreadAlong, tilesNearestTo, villageMap } from '../fightMaps'
import { distance, isRampart, sameTile, tileKey, type BattleMap } from '../../grid'

const small: BattleMap = { cols: 3, rows: 3, walls: [], lakes: [], forests: [] }
const keys = (tiles: { x: number; y: number }[]) => tiles.map(tileKey)

describe('the ambush map', () => {
  it('is 20 x 12: 240 tiles, twice the old 15 x 8 (n asked for 2x), with the ring of carts in the middle', () => {
    const map = ambushMap(new SeededDice(1))
    expect(map).toMatchObject({ cols: 20, rows: 12 })
    expect(map.cols * map.rows).toBe(240)
    // The middle of a 20-wide map sits between columns 9 and 10; of a 12-tall map, between rows 5 and 6.
    expect([9, 10]).toContain(CART_RING_CENTRE.x)
    expect([5, 6]).toContain(CART_RING_CENTRE.y)
  })

  it('is the usual size, with only a few forests and never one in the ring of carts or its middle', () => {
    for (let seed = 0; seed < 30; seed++) {
      const map = ambushMap(new SeededDice(seed))
      expect(map).toMatchObject({ cols: AMBUSH_MAP_COLS, rows: AMBUSH_MAP_ROWS, walls: [], lakes: [] })
      expect(map.forests.length).toBeGreaterThanOrEqual(AMBUSH_FORESTS.min)
      expect(map.forests.length).toBeLessThanOrEqual(AMBUSH_FORESTS.max)
      const ringBlock = [CART_RING_CENTRE, ...cartRingTiles(), gapTile]
      expect(map.forests.some((tile) => ringBlock.some((spot) => sameTile(tile, spot)))).toBe(false)
    }
  })

  it('the same dice give the same map', () => {
    expect(ambushMap(new SeededDice(3))).toEqual(ambushMap(new SeededDice(3)))
  })
})

/** The ring's open tile: straight above its middle square. */
const gapTile = { x: CART_RING_CENTRE.x, y: CART_RING_CENTRE.y - 1 }

describe('the ring of carts', () => {
  it('is 7 tiles: the 8 round the middle square, all but the one straight above it', () => {
    const ring = cartRingTiles()
    expect(ring).toHaveLength(7)
    expect(new Set(keys(ring)).size).toBe(7)
    for (const tile of ring) {
      // Each one touches the middle square, sideways or corner to corner.
      expect(Math.max(Math.abs(tile.x - CART_RING_CENTRE.x), Math.abs(tile.y - CART_RING_CENTRE.y))).toBe(1)
    }
    expect(ring.some((tile) => sameTile(tile, gapTile))).toBe(false)
    expect(ring.some((tile) => sameTile(tile, CART_RING_CENTRE))).toBe(false)
  })

  it('troops start outside the ring: never on a cart, in the gap or in the middle, nor on the edge', () => {
    const map = ambushMap(new SeededDice(3))
    const starts = ambushStartTiles(map)
    const ringBlock = [CART_RING_CENTRE, gapTile, ...cartRingTiles()]
    for (const tile of starts) {
      expect(ringBlock.some((spot) => sameTile(tile, spot))).toBe(false)
      expect(tile.x === 0 || tile.y === 0 || tile.x === map.cols - 1 || tile.y === map.rows - 1).toBe(false)
    }
    // Nearest a cart first: the first tile is right beside one.
    expect(cartRingTiles().some((cart) => distance(starts[0], cart) === 1)).toBe(true)
  })
})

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

describe('the village map', () => {
  const map = villageMap()

  it('has a wall down WALL_COLUMN, open only at the gate', () => {
    for (let y = 0; y < VILLAGE_MAP_ROWS; y++) expect(isRampart(map, { x: WALL_COLUMN, y })).toBe(!GATE_ROWS.includes(y))
    expect(map.walls).toEqual([])
  })

  it('has one gate tile for each gate row, top first', () => {
    expect(gateTiles()).toEqual(GATE_ROWS.map((y) => ({ x: WALL_COLUMN, y })))
  })

  it('insideTiles are all left of the wall', () => {
    const inside = insideTiles(map)
    expect(inside).toHaveLength(WALL_COLUMN * VILLAGE_MAP_ROWS)
    for (const tile of inside) expect(tile.x).toBeLessThan(WALL_COLUMN)
  })

  it('raiders start in the last few columns, shuffled with the dice', () => {
    const spawn = raidSpawnTiles(map, new SeededDice(2))
    expect(spawn).toHaveLength(RAID_SPAWN_COLUMNS * VILLAGE_MAP_ROWS)
    for (const tile of spawn) expect(tile.x).toBeGreaterThanOrEqual(VILLAGE_MAP_COLS - RAID_SPAWN_COLUMNS)
    expect(raidSpawnTiles(map, new SeededDice(2))).toEqual(spawn)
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

