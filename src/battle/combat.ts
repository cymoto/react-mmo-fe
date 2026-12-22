/**
 * Hitting things: how much damage an attack does and whether it's dodged.
 *
 * - Physical damage: 3, plus the attacker's attack (Strength plus weapon),
 *   minus the target's defense (Toughness plus armor).
 * - Magic damage: 3, plus the attacker's spell power (Intelligence plus gear),
 *   minus the target's resistance (Wisdom).
 * - Every hit does at least 1.
 * - Physical hits can be dodged: 5% for each point of Agility the target has
 *   over the attacker, up to 50%. No dodging when the attacker is as quick
 *   or quicker. Magic can't be dodged, and a mortar's holder can't dodge.
 * - Every hit is then rolled up or down by up to 30%. The attacker's Wisdom
 *   steadies their hand: 3% less spread per point, so 10 Wisdom always hits
 *   for the same amount. (A unit's `resistance` is its Wisdom.)
 *
 * All the numbers are first guesses. The rolls use the seeded dice.
 */
import type { SeededDice } from '../core/random'
import type { BattleUnit } from './units'
import { BASE_DAMAGE, DODGE_PER_AGILITY, MAX_DODGE, MAX_DAMAGE_SPREAD, SPREAD_CUT_PER_WISDOM } from '../config/combat'

// These numbers live in the config files (src/config/), so they're easy to change.
export { BASE_DAMAGE, DODGE_PER_AGILITY, MAX_DODGE, MAX_DAMAGE_SPREAD, SPREAD_CUT_PER_WISDOM }

export type DamageKind = 'physical' | 'magic'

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

/** The chance (0 to 0.5) that the target dodges this attacker's physical hit, from how much quicker the target is. */
export function dodgeChance(attacker: BattleUnit, target: BattleUnit): number {
  if (target.noDodge) return 0
  const quicker = Math.max(0, target.agility - attacker.agility)
  return Math.min(MAX_DODGE, quicker * DODGE_PER_AGILITY)
}

/** How far (0 to 0.3) the attacker's hits can roll up or down. A unit's resistance is its Wisdom. */
export function damageSpread(attacker: BattleUnit): number {
  return Math.max(0, MAX_DAMAGE_SPREAD - attacker.resistance * SPREAD_CUT_PER_WISDOM)
}

/** The lowest and highest a hit of `base` damage can roll for this attacker. */
export function damageRange(base: number, attacker: BattleUnit): { min: number; max: number } {
  const spread = damageSpread(attacker)
  return { min: atLeastOne(Math.round(base * (1 - spread))), max: atLeastOne(Math.round(base * (1 + spread))) }
}

/**
 * Rolls a hit of `base` damage up or down within the attacker's spread.
 * A roll of 0 gives the bottom of the range, 0.5 the base, and just under 1 the top.
 */
export function rollDamage(base: number, attacker: BattleUnit, dice: SeededDice): number {
  const swing = (dice.next() * 2 - 1) * damageSpread(attacker)
  return atLeastOne(Math.round(base * (1 + swing)))
}

/** The damage a unit's normal attack would do, before any dodge or roll. Screens show it as a preview. */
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
  if (attacker.attackKind === 'physical' && dice.next() < dodgeChance(attacker, target)) {
    return { dodged: true, damage: 0 }
  }
  const damage = rollDamage(attackDamage(attacker, target), attacker, dice)
  return { dodged: false, damage: halved ? Math.ceil(damage / 2) : damage }
}

function atLeastOne(damage: number): number {
  return Math.max(1, damage)
}
