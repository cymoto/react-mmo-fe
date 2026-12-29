/**
 * Slow: what an ice drake's frost bite leaves behind.
 *
 * A bite that lands slows the target: on its next turn it walks
 * SLOW_MOVE_CUT fewer tiles (never below 0). It works like Haste in reverse
 * (see haste.ts): it goes down by one at the start of each of your turns, so
 * a bite sets it one higher than SLOW_TURNS. A bite during the enemy turn
 * then cuts your next turn's walk, and is gone the turn after.
 *
 * Slow doesn't stack: a new bite only starts it over. The numbers are in
 * src/config/combat.ts. A unit keeps the turns left in `slowTurns`; battles
 * saved before slow don't have it, which counts as 0 (not slowed).
 */
import { SLOW_MOVE_CUT, SLOW_TURNS } from '../../config/combat'
import type { BattleUnit } from '../units'

/** How many more turns the unit stays slowed (0 when it isn't, or the field is missing). */
export const slowTurnsLeft = (unit: BattleUnit): number => {
  return unit.slowTurns ?? 0
}

/** True while the unit is slowed. */
export const isSlowed = (unit: BattleUnit): boolean => {
  return slowTurnsLeft(unit) > 0
}

/** The unit freshly slowed. (+1 because it goes down by one at the start of your next turn.) */
export const slowed = (unit: BattleUnit): BattleUnit => {
  return { ...unit, slowTurns: SLOW_TURNS + 1 }
}

/** How many tiles the slow takes off the unit's walk this turn: SLOW_MOVE_CUT while slowed, else 0. */
export const slowMoveCut = (unit: BattleUnit): number => {
  return isSlowed(unit) ? SLOW_MOVE_CUT : 0
}

/** Every unit's slow one turn closer to wearing off (called at the start of each of your turns). */
export const wearDownSlow = (units: BattleUnit[]): BattleUnit[] => {
  return units.map((unit) => (isSlowed(unit) ? { ...unit, slowTurns: slowTurnsLeft(unit) - 1 } : unit))
}
