/**
 * "How far?": counting steps on the board for the enemy AI.
 *
 * Steps here walk around the map's walls (mountains, lakes, ice, village
 * walls) but ignore units, so they answer "how far is it, as the map
 * goes?". For a walk that goes around units too, see pathfinding.ts.
 * everyTile lists the whole board, for the searches that check every tile.
 */
import type { Battle } from '../../battleState'
import { tileKey, type BattleMap, type Tile } from '../../grid'
import { stepsToEverywhere } from '../../board/paths'
import { livingPlayers } from './sides'

/**
 * A function that says how many steps it takes to walk from `from` to any
 * tile, going around walls. Tiles that can't be reached at all count as Infinity.
 *
 * Only the map counts here, not units. The walk is worked out once, up
 * front (one breadth-first search, see paths.ts), so asking about many
 * tiles afterwards is cheap.
 */
export const stepCounter = (battle: Battle, from: Tile): (to: Tile) => number => {
  const steps = stepsToEverywhere(battle.map, from)
  return (to) => steps.get(tileKey(to)) ?? Infinity
}

/** The fewest steps from a tile to any living adventurer (Infinity if none is left, or none can be reached). */
export const stepsToNearestPlayer = (battle: Battle, tile: Tile): number => {
  return nearestPlayerCounter(battle)(tile)
}

/**
 * Like stepsToNearestPlayer, for asking about many tiles: one search from
 * each adventurer is done up front (walking is the same both ways, so steps
 * from them to a tile are steps from the tile to them), and each question
 * after that is just a few lookups. On a big map that's far quicker than a
 * new search for every tile.
 */
export const nearestPlayerCounter = (battle: Battle): (tile: Tile) => number => {
  const fromEachPlayer = livingPlayers(battle).map((player) => stepCounter(battle, player.tile))
  return (tile) => Math.min(...fromEachPlayer.map((stepsFrom) => stepsFrom(tile)))
}

/** Every tile on the map, row by row from the top, left to right in each row. */
export const everyTile = (map: BattleMap): Tile[] => {
  const tiles: Tile[] = []
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) tiles.push({ x, y })
  }
  return tiles
}
