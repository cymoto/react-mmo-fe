/**
 * Who a guardian looks after, and who it stands in the way of.
 *
 * A guarding enemy (see planGuard in ../modes/modePlanners.ts) protects the
 * ally in the most danger, and blocks the adventurer closest to that ally.
 * "Closest" counts steps around the walls (see ../senses/steps.ts).
 */
import type { Battle } from '../../battleState'
import type { BattleUnit } from '../../units'
import { livingPlayers, protectedAllies } from '../senses/sides'
import { stepCounter, stepsToNearestPlayer } from '../senses/steps'

/** Of the allies this guardian protects, the one with an adventurer fewest steps away. */
export const allyInMostDanger = (battle: Battle, guardian: BattleUnit): BattleUnit => {
  return closestTo(protectedAllies(battle, guardian), (ally) => stepsToNearestPlayer(battle, ally.tile))
}

/** The living adventurer fewest steps (around walls) from this unit. */
export const nearestPlayerTo = (battle: Battle, unit: BattleUnit): BattleUnit => {
  const stepsFromUnit = stepCounter(battle, unit.tile)
  return closestTo(livingPlayers(battle), (player) => stepsFromUnit(player.tile))
}

/** The unit with the lowest `steps` (the first one on a tie). */
const closestTo = (units: BattleUnit[], steps: (unit: BattleUnit) => number): BattleUnit => {
  return units.reduce((best, unit) => (steps(unit) < steps(best) ? unit : best))
}
