/**
 * Reach: who a unit's normal attack can hit from where it stands.
 *
 * A target is in reach when it's no nearer than the unit's closest reach
 * (a mortar can't hit anyone right next to it) and no further than its
 * furthest, and no mountain stands between them (shots fly over lakes; a
 * mortar's shots arc over mountains too). A musket can't shoot on a turn its
 * holder has walked.
 */
import { distance, hasLineOfSight, sameTile, type BattleMap, type Tile } from '../grid'
import type { BattleUnit } from '../units'

/**
 * True if the unit can hit the target with a normal attack from where it
 * stands: an enemy still standing, within reach, with no mountain in the way
 * (shots fly over lakes; a mortar's shots arc over mountains too). A musket can't shoot on a turn its
 * holder has walked (taking the walk back lets it shoot again).
 */
export function canAttack(unit: BattleUnit, target: BattleUnit, map: BattleMap): boolean {
  if (target.side === unit.side || target.hp <= 0) return false
  if (unit.cantMoveAndShoot && hasWalked(unit)) return false
  return inReach(unit, unit.tile, target.tile) && canShootOver(unit, map, target.tile)
}

/** True if the target's tile is no nearer than the unit's closest reach and no further than its furthest. */
export function inReach(unit: BattleUnit, from: Tile, to: Tile): boolean {
  const steps = distance(from, to)
  return steps >= unit.minAttackRange && steps <= unit.attackRange
}

/** True if nothing blocks the shot: a mortar arcs over everything, anything else needs a clear line (see hasLineOfSight). */
function canShootOver(unit: BattleUnit, map: BattleMap, to: Tile): boolean {
  return unit.arcs || hasLineOfSight(map, unit.tile, to)
}

/** True if the unit has stepped off the tile it started this turn on. */
export function hasWalked(unit: BattleUnit): boolean {
  return unit.movedFrom !== null && !sameTile(unit.movedFrom, unit.tile)
}
