/**
 * The village map, where garrison troops hold the gate against a raid (see
 * fightSetups.ts). It's 15 x 8 (sizes in src/config/fights.ts): a wall
 * (ramparts) down WALL_COLUMN, the whole height of the map except the gate in
 * the middle (GATE_ROWS), where the two doors stand. Like a lake, nobody walks
 * onto the wall, but shots and spells fly over it.
 *
 * Also here: where each side starts (insideTiles, raidSpawnTiles) and the gate's tiles.
 */
import type { SeededDice } from '../../core/random'
import { GATE_ROWS, RAID_SPAWN_COLUMNS, VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS, WALL_COLUMN } from '../../config/fights'
import { everyTile, type BattleMap, type Tile } from '../grid'
import { openMap, shuffled } from './mapTiles'

/** The village map: open ground with the wall down WALL_COLUMN, open only at the gate. */
export const villageMap = (): BattleMap => {
  const ramparts: Tile[] = []
  for (let y = 0; y < VILLAGE_MAP_ROWS; y++) if (!GATE_ROWS.includes(y)) ramparts.push({ x: WALL_COLUMN, y })
  return { ...openMap(VILLAGE_MAP_COLS, VILLAGE_MAP_ROWS), ramparts }
}

/** The gate's two tiles, top first: one door stands on each. */
export const gateTiles = (): Tile[] => {
  return GATE_ROWS.map((y) => ({ x: WALL_COLUMN, y }))
}

/** Every tile inside the wall (left of it), row by row: where the troops start. */
export const insideTiles = (map: BattleMap): Tile[] => {
  return everyTile(map).filter((tile) => tile.x < WALL_COLUMN)
}

/** The tiles in the last RAID_SPAWN_COLUMNS columns on the right, shuffled with the dice: where the raiders start. */
export const raidSpawnTiles = (map: BattleMap, dice: SeededDice): Tile[] => {
  return shuffled(
    everyTile(map).filter((tile) => tile.x >= map.cols - RAID_SPAWN_COLUMNS),
    dice,
  )
}
