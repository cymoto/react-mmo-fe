/**
 * Who twin pistols can hit (Noelani's, see twinPistols.ts): an enemy still standing, no nearer
 * than 1 tile and no further than the pistols' range, with no mountain in between (shots fly
 * over lakes), while she has a shot left this turn.
 *
 * It's in its own small file because the normal attack's reach (src/battle/attacks/reach.ts) asks it
 * about Noelani, and this file only needs the grid, so the two don't import each other.
 */
import { distance, hasLineOfSight, type BattleMap } from '../../battle/grid'
import type { BattleUnit } from '../../battle/units'
import { twinPistolsOf } from './uniqueHeroUnit'

/** How many shots the unit has left this turn: its pistols' shots a turn less what it has fired. 0 for a unit without twin pistols. */
export const shotsLeft = (unit: BattleUnit): number => {
  const pistols = twinPistolsOf(unit)
  if (!pistols) return 0
  return Math.max(0, pistols.shotsPerTurn - (unit.splitTurn?.shotsFired ?? 0))
}

/** True if the unit's twin pistols can hit the target from where the unit stands now (see the top of this file). */
export const twinPistolsCanHit = (unit: BattleUnit, target: BattleUnit, map: BattleMap): boolean => {
  const pistols = twinPistolsOf(unit)
  if (!pistols || shotsLeft(unit) === 0) return false
  if (target.side === unit.side || target.hp <= 0) return false
  const steps = distance(unit.tile, target.tile)
  return steps >= 1 && steps <= pistols.range && hasLineOfSight(map, unit.tile, target.tile)
}
