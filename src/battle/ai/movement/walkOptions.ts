/**
 * The walks an enemy could take this turn, and the shared tools for picking
 * the best one. Every "where do I walk?" module (movement.ts, shooting,
 * healing, the dragon's breath) starts from walkablePaths and picks with
 * these, so they all walk the same way and break ties the same way.
 */
import { moveTargets, type Battle } from '../../battleState'
import type { Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { nearestPlayerCounter } from '../senses/steps'
import { compareNumbers } from '../ranking'

/** A walk from the unit's tile: the first tile is where it stands now, the last is where it stops. */
export type Path = Tile[]

/** Gives a tile a score; the AI walks to the lowest. */
export type TileScore = (tile: Tile) => number

/** Every walk the unit can make this turn (including standing still). */
export const walkablePaths = (battle: Battle, unit: BattleUnit, moveRange: number): Path[] => {
  return [...moveTargets(battle, unit, moveRange).values()]
}

/** Where a walk stops. */
export const endOf = (path: Path): Tile => {
  return path[path.length - 1]
}

/** Every tile the unit can stop on this turn (including where it stands). */
export const walkableTiles = (battle: Battle, unit: BattleUnit, moveRange: number): Tile[] => {
  return walkablePaths(battle, unit, moveRange).map(endOf)
}

/** The path whose end tile scores lowest. On a tie, the one with fewer steps (then the first one found). */
export const bestPath = (paths: Path[], score: TileScore): Path => {
  return paths.reduce((best, path) => {
    const difference = compareNumbers(score(endOf(path)), score(endOf(best)))
    const scoresLower = difference < 0
    const tiesWithAShorterWalk = difference === 0 && path.length < best.length
    return scoresLower || tiesWithAShorterWalk ? path : best
  })
}

/**
 * A score that is lowest on the tile furthest from every adventurer.
 * Our "best" is always the lowest score, so the minus sign turns
 * "most steps away" into "lowest score".
 */
export const furthestFromPlayers = (battle: Battle): TileScore => {
  const stepsToNearest = nearestPlayerCounter(battle)
  return (tile) => -stepsToNearest(tile)
}

/** Of these tiles, the one furthest from every adventurer (the first one on a tie, however long the walk). */
export const safestTile = (battle: Battle, tiles: Tile[]): Tile => {
  const danger = furthestFromPlayers(battle)
  return tiles.reduce((best, tile) => (compareNumbers(danger(tile), danger(best)) < 0 ? tile : best))
}
