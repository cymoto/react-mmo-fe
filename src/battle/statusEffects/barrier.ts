/**
 * Barrier: a miracle that shields an ally.
 *
 * While it's up, every hit the unit takes (attacks, spells, blasts, a
 * boulder's splash, a wraith's drain) is BARRIER_BLOCK smaller, never below 0.
 * It lasts BARRIER_TURNS of your turns: at the start of each of your turns it
 * goes down by one, and at 0 it's gone. Casting it again starts it over (it
 * doesn't stack). The numbers are in src/config/miracles.ts.
 *
 * A unit keeps the turns left in `barrierTurns` (0 means no Barrier).
 */
import { BARRIER_BLOCK, BARRIER_TURNS } from '../../config/miracles'
import type { BattleUnit } from '../units'
import { sparkleDamage } from '../../uniqueHeroes/combat/talents/faeStatuses'

/** True while the unit's Barrier is up. */
export const hasBarrier = (unit: BattleUnit): boolean => {
  return unit.barrierTurns > 0
}

/**
 * The damage the unit really takes from a hit of `damage`, after its Barrier (if any), and then
 * Vairess's Sparkleshield (if up: halved, at least 1; see uniqueHeroes/combat/talents/faeStatuses.ts).
 */
export const blockDamage = (unit: BattleUnit, damage: number): number => {
  const afterBarrier = hasBarrier(unit) ? Math.max(0, damage - BARRIER_BLOCK) : damage
  return sparkleDamage(unit, afterBarrier)
}

/** The unit with a fresh Barrier, good for BARRIER_TURNS turns. */
export const raiseBarrier = (unit: BattleUnit): BattleUnit => {
  return { ...unit, barrierTurns: BARRIER_TURNS }
}

/** Every unit's Barrier one turn closer to ending (called at the start of each of your turns). */
export const wearDownBarriers = (units: BattleUnit[]): BattleUnit[] => {
  return units.map((unit) => (hasBarrier(unit) ? { ...unit, barrierTurns: unit.barrierTurns - 1 } : unit))
}
