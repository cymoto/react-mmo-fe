/**
 * Finding paths on the battle grid.
 *
 * Both helpers here use "breadth-first search": start at one tile, look at
 * its neighbors, then their neighbors, and so on, one step further each
 * round. The first time a tile is reached is always by the shortest route.
 */
import { distance, isBlocked as isTerrainBlocked, neighbors, tileKey, type BattleMap, type Tile } from './grid'

/** For every reachable tile (by its key), the shortest path to it. The path starts with the start tile. */
export type Reachable = Map<string, Tile[]>

/**
 * Every tile a unit can walk to in at most `moveRange` steps, with the
 * shortest path to each. Walls and tiles where `isBlocked` says true can't
 * be walked through. The start tile is always included (a move of 0).
 */
export function findReachable(
  map: BattleMap,
  start: Tile,
  moveRange: number,
  isBlocked: (tile: Tile) => boolean,
): Reachable {
  const paths: Reachable = new Map([[tileKey(start), [start]]])
  let frontier = [start]
  for (let step = 0; step < moveRange; step++) {
    const nextFrontier: Tile[] = []
    for (const tile of frontier) {
      for (const next of openNeighbors(map, tile, isBlocked)) {
        if (paths.has(tileKey(next))) continue
        paths.set(tileKey(next), [...paths.get(tileKey(tile))!, next])
        nextFrontier.push(next)
      }
    }
    frontier = nextFrontier
  }
  return paths
}

/**
 * How many steps it takes to walk from `from` to every tile on the map,
 * going around walls (units don't block). Enemies use it to find the way
 * toward an adventurer.
 */
export function stepsToEverywhere(map: BattleMap, from: Tile): Map<string, number> {
  const steps = new Map([[tileKey(from), 0]])
  let frontier = [from]
  while (frontier.length > 0) {
    const nextFrontier: Tile[] = []
    for (const tile of frontier) {
      for (const next of openNeighbors(map, tile, () => false)) {
        if (steps.has(tileKey(next))) continue
        steps.set(tileKey(next), steps.get(tileKey(tile))! + 1)
        nextFrontier.push(next)
      }
    }
    frontier = nextFrontier
  }
  return steps
}

/** The neighbors of a tile that aren't mountains or lakes, or otherwise blocked (like by an enemy). */
function openNeighbors(map: BattleMap, tile: Tile, isBlockedByUnit: (tile: Tile) => boolean): Tile[] {
  return neighbors(map, tile).filter((next) => !isTerrainBlocked(map, next) && !isBlockedByUnit(next))
}

/**
 * The gold arrow on your turn, Fire Emblem style, as the mouse moves to `target`:
 * - going back over the arrow shrinks it back to that tile,
 * - moving to the next tile adds it, as long as the arrow stays within the move range,
 * - anything else takes the shortest route to the target.
 * A target out of reach leaves the arrow as it is.
 */
export function nextArrowPath(current: Tile[], target: Tile, reachable: Reachable, moveRange: number): Tile[] {
  const shortest = reachable.get(tileKey(target))
  if (!shortest) return current

  const alreadyOnArrowAt = current.findIndex((tile) => tileKey(tile) === tileKey(target))
  if (alreadyOnArrowAt >= 0) return current.slice(0, alreadyOnArrowAt + 1)

  const arrowTip = current[current.length - 1]
  const isNextStep = distance(arrowTip, target) === 1
  // The arrow's first tile is where the unit stands, so it has one fewer step than tiles.
  const stepsSoFar = current.length - 1
  if (isNextStep && stepsSoFar < moveRange) return [...current, target]

  return shortest
}
