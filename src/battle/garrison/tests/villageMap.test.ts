import { describe, expect, it } from 'vitest'
import { GATE_ROWS, RAID_SPAWN_COLUMNS, VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS, WALL_COLUMN } from '../../../config/fights'
import { SeededDice } from '../../../core/random'
import { gateTiles, insideTiles, raidSpawnTiles, villageMap } from '../villageMap'
import { isRampart } from '../../grid'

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
