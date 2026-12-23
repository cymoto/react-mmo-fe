/**
 * "Can I hit them from here?" and "can I stand there?": the two questions
 * every part of the enemy AI asks about a single tile.
 *
 * Kept in their own file because movement, shooting, healing, pathfinding
 * and chokepoints all need them, and they must all give the same answer.
 */
import { unitAt, type Battle } from '../battleState'
import { distance, hasLineOfSight, type BattleMap, type Tile } from '../grid'
import type { BattleUnit } from '../units'
import { livingCarts, livingPlayers } from './battleView'

/**
 * True if the unit, standing on `tile`, can hit the target: the target is
 * within the unit's attack range (not too close, not too far), and no
 * mountain blocks the line between them. A unit whose shots arc (like a
 * mortar) fires over mountains, so it needs no clear line.
 */
export function canHitFrom(map: BattleMap, tile: Tile, unit: BattleUnit, target: BattleUnit): boolean {
  return isWithinAttackRange(unit, distance(tile, target.tile)) && (unit.arcs || hasLineOfSight(map, tile, target.tile))
}

/** True if a target this many steps away is neither too close (minimum range) nor too far (attack range). */
export function isWithinAttackRange(unit: BattleUnit, steps: number): boolean {
  return steps >= unit.minAttackRange && steps <= unit.attackRange
}

/**
 * True if the unit, standing on `tile`, could hit at least one living adventurer, or a convoy's cart.
 * (Not a gate door: a shooter doesn't stop to shoot planks while it could shoot over the wall.)
 */
export function canShootSomeoneFrom(battle: Battle, unit: BattleUnit, tile: Tile): boolean {
  return [...livingCarts(battle), ...livingPlayers(battle)].some((target) => canHitFrom(battle.map, tile, unit, target))
}

/** True if nobody but this unit stands on the tile, so it could stop there. */
export function isFreeFor(battle: Battle, tile: Tile, unit: BattleUnit): boolean {
  const standing = unitAt(battle, tile)
  return !standing || standing.id === unit.id
}
