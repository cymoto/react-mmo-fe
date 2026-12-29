/**
 * Where an enemy walks to, for each kind of plan: charging in, kiting,
 * fleeing, guarding an ally and holding a gap. (Shooters pick their spot in
 * ../shooting/shooting.ts.)
 *
 * Every function here looks at all the walks the enemy can make this turn
 * (see walkOptions.ts), scores the tile at the end of each, and picks the
 * best with bestPath. Lower scores are better. On a tie it takes the walk
 * with fewer steps.
 */
import type { Battle } from '../../battleState'
import type { Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { stepCounter } from '../senses/steps'
import { stepsToHit } from '../senses/pathfinding'
import { canHitFrom } from '../senses/reach'
import { bestPath, endOf, furthestFromPlayers, walkablePaths } from './walkOptions'

/** Says yes or no about a tile. */
type TileTest = (tile: Tile) => boolean

/**
 * Charging in: the tile this turn that leaves the fewest steps until it can
 * hit the target, following the real path around walls and units (see
 * pathfinding.ts). If it can already hit from several tiles, the one with
 * the shortest walk. If there's no path at all, it just edges toward the
 * target around the walls.
 */
export const tileToAttack = (battle: Battle, unit: BattleUnit, target: BattleUnit, moveRange: number): Tile => {
  const paths = walkablePaths(battle, unit, moveRange)
  const stepsUntilInReach = stepsToHit(battle, unit, target)
  const best = endOf(bestPath(paths, stepsUntilInReach))
  if (stepsUntilInReach(best) < Infinity) return best
  return endOf(bestPath(paths, stepCounter(battle, target.tile)))
}

/**
 * Kiting: of the tiles from where it can hit the target, the one furthest
 * from every adventurer, so melee fighters have a long walk to reach it.
 * If it can't hit the target this turn, it just walks closer like a charger.
 */
export const tileToKite = (battle: Battle, unit: BattleUnit, target: BattleUnit, moveRange: number): Tile => {
  const hitting = walkablePaths(battle, unit, moveRange).filter((path) => canHitFrom(battle.map, endOf(path), unit, target))
  if (hitting.length === 0) return tileToAttack(battle, unit, target, moveRange)
  return endOf(bestPath(hitting, furthestFromPlayers(battle)))
}

/** Fleeing: the tile furthest from every adventurer. */
export const tileToFlee = (battle: Battle, unit: BattleUnit, moveRange: number): Tile => {
  return endOf(bestPath(walkablePaths(battle, unit, moveRange), furthestFromPlayers(battle)))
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
export const tileToGuard = (battle: Battle, unit: BattleUnit, ally: BattleUnit, threat: BattleUnit, moveRange: number): Tile => {
  const fromAlly = stepCounter(battle, ally.tile)
  const isInTheWay = inTheWayTest(battle, threat, ally)
  const paths = walkablePaths(battle, unit, moveRange)
  const blocking = paths.filter((path) => isInTheWay(endOf(path)))
  return endOf(bestPath(blocking.length > 0 ? blocking : paths, fromAlly))
}

/**
 * A test for "does this tile lie on a shortest walk from `from` to `to`?":
 * steps from `from` to the tile plus steps from the tile to `to` add up to
 * the whole walk. (Steps walk around walls, see stepCounter.)
 */
const inTheWayTest = (battle: Battle, from: BattleUnit, to: BattleUnit): TileTest => {
  const fromStart = stepCounter(battle, from.tile)
  const fromEnd = stepCounter(battle, to.tile)
  const wholeWalk = fromStart(to.tile)
  return (tile) => fromStart(tile) + fromEnd(tile) === wholeWalk
}

/**
 * Holding a chokepoint (see chokepoints.ts): walk onto the gap if it can be
 * reached this turn, otherwise as close to it as possible. Once there, the
 * best tile is the one it already stands on, so it stays put.
 */
export const tileToHold = (battle: Battle, unit: BattleUnit, gap: Tile, moveRange: number): Tile => {
  return endOf(bestPath(walkablePaths(battle, unit, moveRange), stepCounter(battle, gap)))
}
