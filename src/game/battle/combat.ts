/**
 * Hitting things: how much damage an attack does and whether it's dodged.
 *
 * - Physical damage: 3, plus the attacker's attack (Strength plus weapon),
 *   minus the target's defense (Toughness plus armor).
 * - Magic damage: 3, plus the attacker's spell power (Intelligence plus gear),
 *   minus the target's resistance (Wisdom).
 * - Every hit does at least 1.
 * - Physical hits can be dodged: 3% per Agility of the target, up to 30%.
 *   Magic can't be dodged.
 *
 * All the numbers are first guesses. The dodge roll uses the seeded dice.
 */
import type { SeededDice } from '../random'
import type { BattleUnit } from './units'

export type DamageKind = 'physical' | 'magic'

/** Every hit starts from this much damage before stats are counted. */
export const BASE_DAMAGE = 3
export const DODGE_PER_AGILITY = 0.03
export const MAX_DODGE = 0.3

export function physicalDamage(attacker: BattleUnit, target: BattleUnit): number {
  return atLeastOne(BASE_DAMAGE + attacker.attack - target.defense)
}

export function magicDamage(attacker: BattleUnit, target: BattleUnit): number {
  return magicDamageFrom(attacker.spellPower, target)
}

/** Magic damage from any power number (spells use spell power, miracles use miracle power). */
export function magicDamageFrom(power: number, target: BattleUnit): number {
  return atLeastOne(BASE_DAMAGE + power - target.resistance)
}

/** The chance (0 to 0.3) that the target dodges a physical hit. */
export function dodgeChance(target: BattleUnit): number {
  if (target.noDodge) return 0
  return Math.min(MAX_DODGE, target.agility * DODGE_PER_AGILITY)
}

/** The damage a unit's normal attack would do, before any dodge. Screens show it as a preview. */
export function attackDamage(attacker: BattleUnit, target: BattleUnit): number {
  return attacker.attackKind === 'magic' ? magicDamage(attacker, target) : physicalDamage(attacker, target)
}

export interface AttackResult {
  dodged: boolean
  /** 0 when dodged. */
  damage: number
}

/**
 * One normal attack. `halved` is true while the target is shielded (a quest
 * event can give the party a shield for the first enemy turn).
 */
export function resolveAttack(attacker: BattleUnit, target: BattleUnit, dice: SeededDice, halved: boolean): AttackResult {
  if (attacker.attackKind === 'physical' && dice.next() < dodgeChance(target)) {
    return { dodged: true, damage: 0 }
  }
  const damage = attackDamage(attacker, target)
  return { dodged: false, damage: halved ? Math.ceil(damage / 2) : damage }
}

function atLeastOne(damage: number): number {
  return Math.max(1, damage)
}
