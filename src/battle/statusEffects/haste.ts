/**
 * Haste: a spell that lets an ally walk farther.
 *
 * While it's up, the unit walks HASTE_MOVE more tiles each turn. It lasts the
 * rest of the turn it's cast on (handy if the target hasn't walked yet), then
 * HASTE_TURNS more of your turns. Like Barrier, it goes down by one at the
 * start of each of your turns, so casting sets it one higher than that.
 * Casting it again starts it over (it doesn't stack). The numbers are in
 * src/config/spells.ts.
 *
 * A unit keeps the turns left in `hasteTurns` (0 means not hasted).
 */
import { HASTE_MOVE, HASTE_TURNS } from '../../config/miracles'
import { slowMoveCut } from './slow'
import type { BattleUnit } from '../units'

/** True while the unit is hasted. */
export const isHasted = (unit: BattleUnit): boolean => {
  return unit.hasteTurns > 0
}

/**
 * How many tiles the unit can walk this turn: its usual move, plus Haste's if it's hasted,
 * less an ice drake's slow if it's slowed (see slow.ts). Never below 0.
 */
export const currentMoveRange = (unit: BattleUnit): number => {
  return Math.max(0, unit.moveRange + (isHasted(unit) ? HASTE_MOVE : 0) - slowMoveCut(unit))
}

/** The unit with a fresh Haste. (+1 because it goes down by one at the start of your next turn.) */
export const hasten = (unit: BattleUnit): BattleUnit => {
  return { ...unit, hasteTurns: HASTE_TURNS + 1 }
}

/** Every unit's Haste one turn closer to ending (called at the start of each of your turns). */
export const wearDownHaste = (units: BattleUnit[]): BattleUnit[] => {
  return units.map((unit) => (isHasted(unit) ? { ...unit, hasteTurns: unit.hasteTurns - 1 } : unit))
}
