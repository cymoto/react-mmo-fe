/**
 * Hit points: the two tiny rules for a unit losing or getting back HP, so
 * every attack, spell and ability caps them the same way.
 */
import type { BattleUnit } from './units'
import { faeTrickSaves, slippedAway } from '../uniqueHeroes/combat/talents/faeStatuses'

/**
 * The unit after losing `damage` HP, never below 0. A convoy cart also counts the hit (see BattleUnit.hitsTaken).
 * Vairess's Fae trick turns a hit that would bring her to 0 into a dodge instead: no HP lost, and the trick
 * ends (see uniqueHeroes/combat/talents/faeStatuses.ts). The places that log hits say so with lineForHit.
 */
export const withDamageTaken = (unit: BattleUnit, damage: number): BattleUnit => {
  if (faeTrickSaves(unit, damage)) return slippedAway(unit)
  const hurt = { ...unit, hp: Math.max(0, unit.hp - damage) }
  return unit.structure === 'cart' && damage > 0 ? { ...hurt, hitsTaken: (unit.hitsTaken ?? 0) + 1 } : hurt
}

/** The unit after getting back `amount` HP, never above its most HP. */
export const withHealing = (unit: BattleUnit, amount: number): BattleUnit => {
  return { ...unit, hp: Math.min(unit.maxHp, unit.hp + amount) }
}

/**
 * A share of the unit's most HP (like 0.25 for a quarter), rounded, but never less than 1.
 * Poison, a chaos siren's rest and a coward catching its breath all count HP this way.
 */
export const shareOfMostHp = (maxHp: number, share: number): number => {
  return Math.max(1, Math.round(maxHp * share))
}

/** True for a unit that has lost some HP but is still standing (so healing would do something). */
export const isHurtButStanding = (unit: BattleUnit): boolean => {
  return unit.hp > 0 && unit.hp < unit.maxHp
}
