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
 *   or quicker. Standing in a forest adds 20% more. Magic can't be dodged,
 *   and a mortar's holder can't dodge.
 * - Every hit is then rolled up or down by up to 30%. The attacker's Wisdom
 *   steadies their hand: 3% less spread per point, so 10 Wisdom always hits
 *   for the same amount. (A unit's `resistance` is its Wisdom.)
 *
 * All the numbers are first guesses, kept in src/config/combat.ts (and FOREST_DODGE
 * in src/config/terrain.ts). The rolls use the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import type { BattleUnit } from '../units'
import { isForest, type BattleMap } from '../grid'
import { FOREST_DODGE } from '../../config/terrain'
// These numbers live in the config files (src/config/), so they're easy to change.
import { BASE_DAMAGE, DODGE_PER_AGILITY, MAX_DODGE, MAX_DAMAGE_SPREAD, SPREAD_CUT_PER_WISDOM } from '../../config/combat'
import { dustMisses } from '../../uniqueHeroes/combat/talents/faeStatuses'

export type DamageKind = 'physical' | 'magic'

/** A physical hit's damage before the roll: 3 + attack - the target's defense, at least 1. */
export const physicalDamage = (attacker: BattleUnit, target: BattleUnit): number => {
  return atLeastOne(BASE_DAMAGE + attacker.attack - target.defense)
}

/** A magic attack's damage before the roll: 3 + spell power - the target's resistance, at least 1. */
export const magicDamage = (attacker: BattleUnit, target: BattleUnit): number => {
  return magicDamageFrom(attacker.spellPower, target)
}

/** Magic damage from any power number (spells use spell power, miracles use miracle power). */
export const magicDamageFrom = (power: number, target: BattleUnit): number => {
  return atLeastOne(BASE_DAMAGE + power - target.resistance)
}

/**
 * A spell's damage after the cast's power (how well the casting game went, see castAttempt.ts),
 * or a shot's after its aim (a bullseye, see aimAttempt.ts): multiplied and rounded, at least 1.
 * A power of 1 changes nothing.
 */
export const poweredAmount = (amount: number, power: number): number => {
  return atLeastOne(Math.round(amount * power))
}

/**
 * The chance that the target dodges this attacker's physical hit: up to 0.5 from how much
 * quicker the target is, plus FOREST_DODGE if the target stands in a forest on `map`.
 * (With no map given, terrain doesn't count.)
 */
export const dodgeChance = (attacker: BattleUnit, target: BattleUnit, map?: BattleMap): number => {
  if (target.noDodge) return 0
  const quicker = Math.max(0, target.agility - attacker.agility)
  const inTrees = map && isForest(map, target.tile) ? FOREST_DODGE : 0
  return Math.min(MAX_DODGE, quicker * DODGE_PER_AGILITY) + inTrees
}

/** How far (0 to 0.3) the attacker's hits can roll up or down. A unit's resistance is its Wisdom. */
export const damageSpread = (attacker: BattleUnit): number => {
  return Math.max(0, MAX_DAMAGE_SPREAD - attacker.resistance * SPREAD_CUT_PER_WISDOM)
}

/** The lowest and highest a hit of `base` damage can roll for this attacker. */
export const damageRange = (base: number, attacker: BattleUnit): { min: number; max: number } => {
  const spread = damageSpread(attacker)
  return { min: atLeastOne(Math.round(base * (1 - spread))), max: atLeastOne(Math.round(base * (1 + spread))) }
}

/**
 * Rolls a hit of `base` damage up or down within the attacker's spread.
 * A roll of 0 gives the bottom of the range, 0.5 the base, and just under 1 the top.
 */
export const rollDamage = (base: number, attacker: BattleUnit, dice: SeededDice): number => {
  // dice.next() is 0 to 1; times 2 minus 1 makes it -1 to 1, so the swing is anywhere in -spread to +spread.
  const swing = (dice.next() * 2 - 1) * damageSpread(attacker)
  return atLeastOne(Math.round(base * (1 + swing)))
}

/** The damage a unit's normal attack would do, before any dodge or roll. Screens show it as a preview. */
export const attackDamage = (attacker: BattleUnit, target: BattleUnit): number => {
  return attacker.attackKind === 'magic' ? magicDamage(attacker, target) : physicalDamage(attacker, target)
}

export interface AttackResult {
  dodged: boolean
  /** 0 when dodged. */
  damage: number
  /** True when it missed because the attacker is covered in Vairess's Fairydust (it counts as dodged too). Left out otherwise. */
  dusted?: boolean
}

/**
 * One normal attack. `halved` is true while the target is shielded (a quest
 * event can give the party a shield for the first enemy turn). `map` lets a forest help the target dodge.
 * An attacker covered in Fairydust first rolls to miss, before the target's dodge (see faeStatuses.ts).
 */
export const resolveAttack = (attacker: BattleUnit, target: BattleUnit, dice: SeededDice, halved: boolean, map?: BattleMap): AttackResult => {
  if (dustMisses(attacker, dice)) return { dodged: true, damage: 0, dusted: true }
  if (attacker.attackKind === 'physical' && dice.next() < dodgeChance(attacker, target, map)) {
    return { dodged: true, damage: 0 }
  }
  const damage = rollDamage(attackDamage(attacker, target), attacker, dice)
  return { dodged: false, damage: shieldHalved(damage, halved) }
}

/**
 * A hit's damage while the party is shielded (a quest event can give the party a shield for the first
 * enemy turn): half, rounded up, so a shielded hit still does at least 1. Unshielded, it's unchanged.
 */
export const shieldHalved = (damage: number, halved: boolean): number => {
  return halved ? Math.ceil(damage / 2) : damage
}

/** Every hit does at least 1. */
const atLeastOne = (damage: number): number => {
  return Math.max(1, damage)
}
