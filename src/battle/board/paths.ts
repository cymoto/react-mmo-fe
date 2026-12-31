/**
 * Finding paths on the battle grid.
 *
 * Both helpers here use "breadth-first search": start at one tile, look at
 * its neighbors, then their neighbors, and so on, one step further each
 * round. The first time a tile is reached is always by the shortest route.
 */
import { distance, neighbors, tileKey, type BattleMap, type Tile } from '../grid'

/** For every reachable tile (by its key), the shortest path to it. The path starts with the start tile. */
export type Reachable = Map<string, Tile[]>

/**
 * Every tile a unit can walk to in at most `moveRange` steps, with the
 * shortest path to each. Walls and tiles where `isBlocked` says true can't
 * be walked through. The start tile is always included (a move of 0).
 * With `flies` (a drake, see flying.ts), mountains and lakes don't block it.
 */
export const findReachable = (
  map: BattleMap,
  start: Tile,
  moveRange: number,
  isBlocked: (tile: Tile) => boolean,
  flies = false,
): Reachable => {
  const paths: Reachable = new Map([[tileKey(start), [start]]])
  const isTerrainBlocked = terrainBlocker(map, flies)
  let frontier = [start]
  for (let step = 0; step < moveRange; step++) {
    const nextFrontier: Tile[] = []
    for (const tile of frontier) {
      for (const next of openNeighbors(map, tile, (next) => isTerrainBlocked(next) || isBlocked(next))) {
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
export const stepsToEverywhere = (map: BattleMap, from: Tile): Map<string, number> => {
  const steps = new Map([[tileKey(from), 0]])
  const isTerrainBlocked = terrainBlocker(map)
  let frontier = [from]
  while (frontier.length > 0) {
    const nextFrontier: Tile[] = []
    for (const tile of frontier) {
      for (const next of openNeighbors(map, tile, isTerrainBlocked)) {
        if (steps.has(tileKey(next))) continue
        steps.set(tileKey(next), steps.get(tileKey(tile))! + 1)
        nextFrontier.push(next)
      }
    }
    frontier = nextFrontier
  }
  return steps
}

/** The neighbors of a tile that `isBlocked` doesn't rule out. */
const openNeighbors = (map: BattleMap, tile: Tile, isBlocked: (tile: Tile) => boolean): Tile[] => {
  return neighbors(map, tile).filter((next) => !isBlocked(next))
}

/**
 * A quick "is this a mountain, lake or village wall?" check for one search.
 * (Same answer as isBlocked in grid.ts.) isBlocked looks through the map's lists every time it's asked,
 * which adds up on a big map (a search asks about every tile, 4 times over).
 * So the blocked tiles are put in a Set once, and each question is then one lookup.
 * For a flyer (`flies`, see flying.ts) only the village wall counts: it flies over mountains and lakes.
 */
export const terrainBlocker = (map: BattleMap, flies = false): (tile: Tile) => boolean => {
  const blocked = new Set(blockingTerrain(map, flies).map(tileKey))
  return (tile) => blocked.has(tileKey(tile))
}

/**
 * The tiles nobody can walk onto: mountains, lakes and a village's wall. Flyers only mind the wall,
 * and on a ship's deck its masts too (a deck's walls are masts, not mountains: guess, for Vairess in a boarding battle).
 */
const blockingTerrain = (map: BattleMap, flies: boolean): Tile[] => {
  const ramparts = map.ramparts ?? []
  if (flies) return map.deck ? [...map.walls, ...ramparts] : ramparts
  return [...map.walls, ...map.lakes, ...ramparts]
}

/**
 * The gold arrow on your turn, Fire Emblem style, as the mouse moves to `target`:
 * - going back over the arrow shrinks it back to that tile,
 * - moving to the next tile adds it, as long as the arrow stays within the move range,
 * - anything else takes the shortest route to the target.
 * A target out of reach leaves the arrow as it is.
 *
 * `canStep` is an extra rule for adding the next tile, for movers with rules of
 * their own (a ship can't sail straight back the way it came, see naval/movement.ts).
 * It's asked about the arrow so far and the tile the mouse is on. Left out, any next tile is fine.
 */
export const nextArrowPath = (
  current: Tile[],
  target: Tile,
  reachable: Reachable,
  moveRange: number,
  canStep: (path: Tile[], next: Tile) => boolean = () => true,
): Tile[] => {
  const shortest = reachable.get(tileKey(target))
  if (!shortest) return current

  const alreadyOnArrowAt = current.findIndex((tile) => tileKey(tile) === tileKey(target))
  if (alreadyOnArrowAt >= 0) return current.slice(0, alreadyOnArrowAt + 1)

  // No arrow yet (it should always hold at least the unit's own tile): start from the shortest route.
  if (current.length === 0) return shortest
  const arrowTip = current[current.length - 1]
  const isNextStep = distance(arrowTip, target) === 1
  // The arrow's first tile is where the unit stands, so it has one fewer step than tiles.
  const stepsSoFar = current.length - 1
  if (isNextStep && stepsSoFar < moveRange && canStep(current, target)) return [...current, target]

  return shortest
}
