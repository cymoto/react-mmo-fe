/**
 * Determination: a miracle that steadies an ally's hands.
 *
 * While it's up, every quick-time game is easier for that unit: the strike
 * game's marker (a melee attack) wanders calmer, and the aiming game's
 * crosshair (a ranged attack) drifts less. The screen runs those games, so
 * this file only says who has it; the numbers are in src/config/miracles.ts
 * (and the screen uses them in src/ui/battle/minigames/strike/strikeSlider.ts and crosshair.ts).
 *
 * Like Haste, it lasts the rest of the turn it's cast on (handy if the target
 * hasn't attacked yet), then DETERMINATION_TURNS more of your turns: it goes
 * down by one at the start of each of your turns, so casting sets it one
 * higher than that. Casting it again starts it over (it doesn't stack).
 *
 * A unit keeps the turns left in `determinationTurns`. Battles saved before
 * Determination don't have the field, which counts as 0 (not determined).
 */
import { DETERMINATION_TURNS } from '../../config/miracles'
import type { BattleUnit } from '../units'

/** How many more of your turns the unit's Determination lasts (0 when it has none, or the field is missing). */
export const determinationTurnsOf = (unit: BattleUnit): number => {
  return unit.determinationTurns ?? 0
}

/** True while the unit has Determination. */
export const hasDetermination = (unit: BattleUnit): boolean => {
  return determinationTurnsOf(unit) > 0
}

/** The unit with a fresh Determination. (+1 because it goes down by one at the start of your next turn.) */
export const steady = (unit: BattleUnit): BattleUnit => {
  return { ...unit, determinationTurns: DETERMINATION_TURNS + 1 }
}

/** Every unit's Determination one turn closer to ending (called at the start of each of your turns). */
export const wearDownDetermination = (units: BattleUnit[]): BattleUnit[] => {
  return units.map((unit) => (hasDetermination(unit) ? { ...unit, determinationTurns: determinationTurnsOf(unit) - 1 } : unit))
}
