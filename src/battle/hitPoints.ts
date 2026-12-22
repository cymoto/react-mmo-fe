/**
 * Hit points: the two tiny rules for a unit losing or getting back HP, so
 * every attack, spell and ability caps them the same way.
 */
import type { BattleUnit } from './units'

/** The unit after losing `damage` HP, never below 0. */
export function withDamageTaken(unit: BattleUnit, damage: number): BattleUnit {
  return { ...unit, hp: Math.max(0, unit.hp - damage) }
}

/** The unit after getting back `amount` HP, never above its most HP. */
export function withHealing(unit: BattleUnit, amount: number): BattleUnit {
  return { ...unit, hp: Math.min(unit.maxHp, unit.hp + amount) }
}
