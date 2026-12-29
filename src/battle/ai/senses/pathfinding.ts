/**
 * Pathfinding for the enemy AI: how many steps a unit needs to get to a
 * tile from where it can hit a target, walking around walls and units.
 *
 * It uses breadth-first search (BFS), the same idea as src/battle/board/paths.ts:
 * start from some tiles, step to their neighbors, then their neighbors, one
 * step further each round. The first time a tile is reached is always by
 * the shortest walk. On a grid where every step costs the same, BFS finds
 * the same shortest paths A* would, just without a guess to speed it up,
 * and our maps are small (at most 30 by 16), so it's plenty fast.
 *
 * The trick here is to search BACKWARDS, from every tile the unit could hit
 * the target from, all at once. The result is a "distance field" (game AI
 * folks also call it a Dijkstra map): for every tile on the map, the steps
 * left until the unit can hit the target. Then:
 * - Infinity at the unit's own tile means there is no path: pick another target.
 * - Walking to whichever reachable tile has the lowest number is the best move.
 *
 * Walking rules, same as the rest of the battle: walls and the other side's
 * units block the way; allies can be walked past but not stood on. A flyer
 * (a drake, see ../flying.ts) flies over mountains and lakes, and can stop on them.
 */
import { unitAt, type Battle } from '../../battleState'
import { canFly } from '../../board/flying'
import { neighbors, tileKey, type Tile } from '../../grid'
import { terrainBlocker } from '../../board/paths'
import { blocksWalkingFor } from '../../board/structures'
import type { BattleUnit } from '../../units'
import { everyTile } from './steps'
import { canHitFrom, isFreeFor } from './reach'

/**
 * For any tile, the steps `unit` would need from there to reach a tile
 * from where it can hit `target`. Infinity means it can't get there at all.
 */
export const stepsToHit = (battle: Battle, unit: BattleUnit, target: BattleUnit): (from: Tile) => number => {
  const steps = distanceField(battle, unit, hittingTiles(battle, unit, target))
  return (from) => steps.get(tileKey(from)) ?? Infinity
}

/**
 * The steps `unit` needs from where it stands now (Infinity if it can't get there).
 * Same answer as stepsToHit(...)(unit.tile), but the search stops as soon as
 * it reaches the unit, which saves searching the rest of a big map.
 */
export const stepsToHitFromHere = (battle: Battle, unit: BattleUnit, target: BattleUnit): number => {
  const steps = distanceField(battle, unit, hittingTiles(battle, unit, target), unit.tile)
  return steps.get(tileKey(unit.tile)) ?? Infinity
}

/** True if `unit` has some path to a tile from where it can hit `target`. */
export const hasPathToHit = (battle: Battle, unit: BattleUnit, target: BattleUnit): boolean => {
  return stepsToHitFromHere(battle, unit, target) < Infinity
}

/**
 * The breadth-first search itself. Every goal tile starts at 0 steps; each
 * round, every tile reached last round passes "my steps + 1" on to the
 * neighbors nobody has reached yet. The result maps tile keys to steps;
 * tiles that never got reached aren't in it.
 * Given `stopAt`, it stops once that tile has its steps (the rest may be missing).
 */
const distanceField = (battle: Battle, unit: BattleUnit, goals: Tile[], stopAt?: Tile): Map<string, number> => {
  const steps = new Map<string, number>()
  for (const tile of goals) steps.set(tileKey(tile), 0)

  const canWalk = walkCheckerFor(battle, unit) // made once for the whole search
  const isDone = () => stopAt !== undefined && steps.has(tileKey(stopAt))
  let frontier = goals // the tiles reached in the last round
  while (frontier.length > 0 && !isDone()) frontier = spreadOneStep(battle, canWalk, frontier, steps)
  return steps
}

/**
 * One round of the search: every tile in `frontier` gives its unreached,
 * walkable neighbors its own step count plus one (written into `steps`).
 * Gives back the tiles reached this round, the next round's frontier.
 */
const spreadOneStep = (battle: Battle, canWalk: (tile: Tile) => boolean, frontier: Tile[], steps: Map<string, number>): Tile[] => {
  const reached: Tile[] = []
  for (const tile of frontier) {
    for (const next of neighbors(battle.map, tile)) {
      if (steps.has(tileKey(next)) || !canWalk(next)) continue
      steps.set(tileKey(next), steps.get(tileKey(tile))! + 1)
      reached.push(next)
    }
  }
  return reached
}

/** Every tile the unit could stop on and hit the target from: in range with a clear line of sight, walkable (for it), and free (or where it already stands). */
const hittingTiles = (battle: Battle, unit: BattleUnit, target: BattleUnit): Tile[] => {
  const isTerrainBlocked = terrainBlocker(battle.map, canFly(unit))
  const canStandAndHitFrom = (tile: Tile) =>
    canHitFrom(battle.map, tile, unit, target) && !isTerrainBlocked(tile) && isFreeFor(battle, tile, unit)
  return everyTile(battle.map).filter(canStandAndHitFrom)
}

/**
 * A "can `unit` walk through this tile?" check for one search.
 * Mountains, lakes, village walls, the other side's living units, carts and doors block the way. Allies don't.
 * A flyer flies over mountains and lakes (see ../flying.ts).
 * The terrain goes in a Set up front (see terrainBlocker), so each question is quick even on a big map.
 */
const walkCheckerFor = (battle: Battle, unit: BattleUnit): (tile: Tile) => boolean => {
  const isTerrainBlocked = terrainBlocker(battle.map, canFly(unit))
  return (tile) => {
    if (isTerrainBlocked(tile)) return false
    const standing = unitAt(battle, tile)
    return !standing || !blocksWalkingFor(standing, unit)
  }
}
