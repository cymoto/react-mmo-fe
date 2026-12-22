/**
 * Where an enemy walks to, for each kind of plan.
 *
 * Every function here looks at all the tiles the enemy can walk to this
 * turn (with the shortest path to each), scores the tile at the end of each
 * path, and picks the best. On a tie it takes the path with fewer steps.
 */
import { moveTargets, type Battle } from '../battleState'
import { distance, hasLineOfSight, type BattleMap, type Tile } from '../grid'
import type { BattleUnit } from '../units'
import { compareNumbers, stepCounter, stepsToNearestPlayer } from './battleView'
import { stepsToHit } from './pathfinding'

/** A walk from the unit's tile: the first tile is where it stands now, the last is where it stops. */
export type Path = Tile[]

/**
 * Charging in: the tile this turn that leaves the fewest steps until it can
 * hit the target, following the real path around walls and units (see
 * pathfinding.ts). If it can already hit from several tiles, the one with
 * the shortest walk. If there's no path at all, it just edges toward the
 * target around the walls.
 */
export function tileToAttack(battle: Battle, unit: BattleUnit, target: BattleUnit, moveRange: number): Tile {
  const paths = walkablePaths(battle, unit, moveRange)
  const stepsLeft = stepsToHit(battle, unit, target)
  const best = bestPath(paths, stepsLeft)
  if (stepsLeft(endOf(best)) < Infinity) return endOf(best)
  return endOf(bestPath(paths, stepCounter(battle, target.tile)))
}

/**
 * Kiting: of the tiles from where it can hit the target, the one furthest
 * from every adventurer, so melee fighters have a long walk to reach it.
 * If it can't hit the target this turn, it just walks closer like a charger.
 */
export function tileToKite(battle: Battle, unit: BattleUnit, target: BattleUnit, moveRange: number): Tile {
  const hitting = walkablePaths(battle, unit, moveRange).filter((path) => canHitFrom(battle.map, endOf(path), unit, target))
  if (hitting.length === 0) return tileToAttack(battle, unit, target, moveRange)
  return endOf(bestPath(hitting, (tile) => -stepsToNearestPlayer(battle, tile)))
}

/** Fleeing: the tile furthest from every adventurer. (The minus sign turns "furthest" into "lowest score".) */
export function tileToFlee(battle: Battle, unit: BattleUnit, moveRange: number): Tile {
  return endOf(bestPath(walkablePaths(battle, unit, moveRange), (tile) => -stepsToNearestPlayer(battle, tile)))
}

/**
 * Guarding: a tile in the way between the threat (an adventurer) and the
 * ally being protected, as close to the ally as possible, like a bodyguard.
 *
 * A tile is "in the way" when it lies on a shortest walk from the threat to
 * the ally: steps from the threat to the tile, plus steps from the tile to
 * the ally, add up to the whole walk. If no such tile can be reached this
 * turn, the guardian walks as close to the ally as it can.
 */
export function tileToGuard(battle: Battle, unit: BattleUnit, ally: BattleUnit, threat: BattleUnit, moveRange: number): Tile {
  const fromThreat = stepCounter(battle, threat.tile)
  const fromAlly = stepCounter(battle, ally.tile)
  const wholeWalk = fromThreat(ally.tile)
  const isInTheWay = (tile: Tile) => fromThreat(tile) + fromAlly(tile) === wholeWalk

  const paths = walkablePaths(battle, unit, moveRange)
  const blocking = paths.filter((path) => isInTheWay(endOf(path)))
  return endOf(bestPath(blocking.length > 0 ? blocking : paths, fromAlly))
}

/**
 * Holding a chokepoint (see chokepoints.ts): walk onto the gap if it can be
 * reached this turn, otherwise as close to it as possible. Once there, the
 * best tile is the one it already stands on, so it stays put.
 */
export function tileToHold(battle: Battle, unit: BattleUnit, gap: Tile, moveRange: number): Tile {
  return endOf(bestPath(walkablePaths(battle, unit, moveRange), stepCounter(battle, gap)))
}

/** Every tile the unit can stop on this turn (including where it stands). */
export function walkableTiles(battle: Battle, unit: BattleUnit, moveRange: number): Tile[] {
  return walkablePaths(battle, unit, moveRange).map(endOf)
}

/** Of these tiles, the one furthest from every adventurer (the first one on a tie). */
export function safestTile(battle: Battle, tiles: Tile[]): Tile {
  const danger = (tile: Tile) => -stepsToNearestPlayer(battle, tile)
  return tiles.reduce((best, tile) => (compareNumbers(danger(tile), danger(best)) < 0 ? tile : best))
}

/** True if the unit, standing on `tile`, can hit the target: in reach, with no mountain in the way. */
export function canHitFrom(map: BattleMap, tile: Tile, unit: BattleUnit, target: BattleUnit): boolean {
  const steps = distance(tile, target.tile)
  const inReach = steps >= unit.minAttackRange && steps <= unit.attackRange
  return inReach && (unit.arcs || hasLineOfSight(map, tile, target.tile))
}

/** Every walk the unit can make this turn (including standing still). */
export function walkablePaths(battle: Battle, unit: BattleUnit, moveRange: number): Path[] {
  return [...moveTargets(battle, unit, moveRange).values()]
}

/** Where a walk stops. */
export function endOf(path: Path): Tile {
  return path[path.length - 1]
}

/** The path whose end tile scores lowest. On a tie, the one with fewer steps (then the first one found). */
function bestPath(paths: Path[], score: (tile: Tile) => number): Path {
  return paths.reduce((best, path) => {
    const difference = compareNumbers(score(endOf(path)), score(endOf(best)))
    return difference < 0 || (difference === 0 && path.length < best.length) ? path : best
  })
}
