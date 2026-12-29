import { describe, expect, it } from 'vitest'
import { AMBUSH_FORESTS, AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS, CART_RING_CENTRE } from '../../../config/fights'
import { SeededDice } from '../../../core/random'
import { ambushMap, ambushStartTiles, cartRingTiles } from '../ambushMap'
import { distance, sameTile, tileKey } from '../../grid'

const keys = (tiles: { x: number; y: number }[]) => tiles.map(tileKey)

describe('the ambush map', () => {
  it('is 20 x 12: 240 tiles, twice the old 15 x 8 (n asked for 2x), with the ring of carts in the middle', () => {
    const map = ambushMap(new SeededDice(1))
    expect(map).toMatchObject({ cols: 20, rows: 12 })
    expect([AMBUSH_MAP_COLS, AMBUSH_MAP_ROWS]).toEqual([20, 12])
    expect(map.cols * map.rows).toBe(240)
    // The middle of a 20-wide map sits between columns 9 and 10; of a 12-tall map, between rows 5 and 6.
    expect([9, 10]).toContain(CART_RING_CENTRE.x)
    expect([5, 6]).toContain(CART_RING_CENTRE.y)
  })

  it('has no mountains or lakes, only a few forests, and never one in the ring of carts or its middle', () => {
    for (let seed = 0; seed < 30; seed++) {
      const map = ambushMap(new SeededDice(seed))
      expect(map).toMatchObject({ walls: [], lakes: [] })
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
