/**
 * Pathfinding for the enemy AI: how many steps a unit needs to get to a
 * tile from where it can hit a target, walking around walls and units.
 *
 * It uses breadth-first search (BFS), the same idea as battle/paths.ts:
 * start from some tiles, step to their neighbors, then their neighbors, one
 * step further each round. The first time a tile is reached is always by
 * the shortest walk. On a grid where every step costs the same, BFS finds
 * the same shortest paths A* would, just without a guess to speed it up,
 * and our maps are tiny (8 by 6), so it's plenty fast.
 *
 * The trick here is to search BACKWARDS, from every tile the unit could hit
 * the target from, all at once. The result is a "distance field" (game AI
 * folks also call it a Dijkstra map): for every tile on the map, the steps
 * left until the unit can hit the target. Then:
 * - Infinity at the unit's own tile means there is no path: pick another target.
 * - Walking to whichever reachable tile has the lowest number is the best move.
 *
 * Walking rules, same as the rest of the battle: walls and the other side's
 * units block the way; allies can be walked past but not stood on.
 */
import { unitAt, type Battle } from '../battle/battleState'
import { distance, hasLineOfSight, isBlocked, neighbors, tileKey, type Tile } from '../battle/grid'
import type { BattleUnit } from '../battle/units'

/**
 * For any tile, the steps `unit` would need from there to reach a tile
 * from where it can hit `target`. Infinity means it can't get there at all.
 */
export function stepsToHit(battle: Battle, unit: BattleUnit, target: BattleUnit): (from: Tile) => number {
  const steps = new Map<string, number>()
  let frontier = hittingTiles(battle, unit, target)
  for (const tile of frontier) steps.set(tileKey(tile), 0)

  while (frontier.length > 0) {
    const nextFrontier: Tile[] = []
    for (const tile of frontier) {
      for (const next of neighbors(battle.map, tile)) {
        if (steps.has(tileKey(next)) || !canWalkThrough(battle, unit, next)) continue
        steps.set(tileKey(next), steps.get(tileKey(tile))! + 1)
        nextFrontier.push(next)
      }
    }
    frontier = nextFrontier
  }
  return (from) => steps.get(tileKey(from)) ?? Infinity
}

/** True if `unit` has some path to a tile from where it can hit `target`. */
export function hasPathToHit(battle: Battle, unit: BattleUnit, target: BattleUnit): boolean {
  return stepsToHit(battle, unit, target)(unit.tile) < Infinity
}

/** Every tile the unit could stop on and hit the target from: in range with a clear line of sight, walkable, and free (or where it already stands). */
function hittingTiles(battle: Battle, unit: BattleUnit, target: BattleUnit): Tile[] {
  return allTiles(battle).filter((tile) => {
    const standing = unitAt(battle, tile)
    const isFree = !standing || standing.id === unit.id
    const steps = distance(tile, target.tile)
    const inReach = steps >= unit.minAttackRange && steps <= unit.attackRange && (unit.arcs || hasLineOfSight(battle.map, tile, target.tile))
    return inReach && !isBlocked(battle.map, tile) && isFree
  })
}

/** Mountains, lakes and the other side's living units block the way. Allies don't. */
function canWalkThrough(battle: Battle, unit: BattleUnit, tile: Tile): boolean {
  if (isBlocked(battle.map, tile)) return false
  const standing = unitAt(battle, tile)
  return !standing || standing.side === unit.side
}

function allTiles(battle: Battle): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < battle.map.rows; y++) {
    for (let x = 0; x < battle.map.cols; x++) tiles.push({ x, y })
  }
  return tiles
}
