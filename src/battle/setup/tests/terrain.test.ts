import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { isBlocked, neighbors, tileKey, type BattleMap, type Tile } from '../../grid'
import { generateTerrain, sidesConnect as terrainSidesConnect } from '../terrain'

/** True if someone could walk from the left column to the right column. Written out again here, so the test doesn't just trust terrain.ts. */
const sidesConnect = (map: BattleMap): boolean => {
  const start: Tile[] = []
  for (let y = 0; y < map.rows; y++) start.push({ x: 0, y })
  const seen = new Set(start.map(tileKey))
  const queue = [...start]
  while (queue.length > 0) {
    const tile = queue.shift()!
    if (tile.x === map.cols - 1) return true
    for (const next of neighbors(map, tile)) {
      if (!isBlocked(map, next) && !seen.has(tileKey(next))) {
        seen.add(tileKey(next))
        queue.push(next)
      }
    }
  }
  return false
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1)

describe('generateTerrain', () => {
  it('makes a 22 x 16 grid: narrow enough to fit a laptop screen without scrolling sideways (n asked)', () => {
    const map = generateTerrain(new SeededDice(1))
    expect(map).toMatchObject({ cols: 22, rows: 16 })
    expect(map.cols * map.rows).toBe(352)
  })

  it('always leaves a way to walk from one side to the other', () => {
    for (const seed of SEEDS) expect(sidesConnect(generateTerrain(new SeededDice(seed)))).toBe(true)
  })

  it('keeps the two starting columns on each side clear', () => {
    for (const seed of SEEDS) {
      const map = generateTerrain(new SeededDice(seed))
      for (const tile of [...map.walls, ...map.lakes]) expect(tile.x >= 2 && tile.x <= map.cols - 3).toBe(true)
    }
  })

  it('grows forests on plains in the middle, never on a mountain or lake', () => {
    let forests = 0
    for (const seed of SEEDS) {
      const map = generateTerrain(new SeededDice(seed))
      forests += map.forests.length
      for (const tile of map.forests) {
        expect(tile.x >= 2 && tile.x <= map.cols - 3).toBe(true)
        expect(isBlocked(map, tile)).toBe(false)
      }
    }
    expect(forests).toBeGreaterThan(0)
  })

  it('is the same for the same seed, and different seeds make different maps', () => {
    expect(generateTerrain(new SeededDice(42))).toEqual(generateTerrain(new SeededDice(42)))
    const layouts = new Set(SEEDS.map((seed) => JSON.stringify(generateTerrain(new SeededDice(seed)))))
    expect(layouts.size).toBeGreaterThan(50)
  })

  it('uses mountains and lakes, and never both on one tile', () => {
    const maps = SEEDS.map((seed) => generateTerrain(new SeededDice(seed)))
    expect(maps.some((map) => map.walls.length > 0)).toBe(true)
    expect(maps.some((map) => map.lakes.length > 0)).toBe(true)
    for (const map of maps) {
      const lakeKeys = new Set(map.lakes.map(tileKey))
      expect(map.walls.some((wall) => lakeKeys.has(tileKey(wall)))).toBe(false)
    }
  })
})

describe('sidesConnect', () => {
  const open: BattleMap = { cols: 4, rows: 3, walls: [], lakes: [], forests: [] }
  const column = (x: number): Tile[] => [0, 1, 2].map((y) => ({ x, y }))

  it('is true on an open map, and around a gap in a wall', () => {
    expect(terrainSidesConnect(open)).toBe(true)
    expect(terrainSidesConnect({ ...open, walls: column(2).slice(0, 2) })).toBe(true)
  })

  it('is false when mountains, or lakes, cut the map in two', () => {
    expect(terrainSidesConnect({ ...open, walls: column(2) })).toBe(false)
    expect(terrainSidesConnect({ ...open, lakes: column(1) })).toBe(false)
  })

  it('lets forests through', () => {
    expect(terrainSidesConnect({ ...open, forests: column(2) })).toBe(true)
  })
})
