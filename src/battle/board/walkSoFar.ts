/**
 * How far a unit has walked this go so far. Units that can act more than once a turn with a walk
 * in between (the default captain on a ship's deck, see boarding/captainTurn.ts, and Noelani, see
 * src/uniqueHeroes/combat/heroTurn.ts) count that walk against their move when they act, so they
 * can only walk what's left of it afterwards.
 */
import { moveTargets, type Battle } from '../battleState'
import { distance, tileKey } from '../grid'
import type { BattleUnit } from '../units'

/**
 * How many steps the walk the unit just made took (0 if it didn't walk): the length of the walking
 * path from where it started to where it stands, by the same walking rules (round walls and enemies).
 */
export const stepsOfThisWalk = (battle: Battle, unit: BattleUnit): number => {
  if (!unit.movedFrom) return 0
  const path = moveTargets(battle, { ...unit, tile: unit.movedFrom }).get(tileKey(unit.tile))
  // No path back (it shouldn't happen): count the straight steps between the two tiles.
  return path ? path.length - 1 : distance(unit.movedFrom, unit.tile)
}
