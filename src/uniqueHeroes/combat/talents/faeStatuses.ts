/**
 * The lasting effects Vairess's Fae talents leave on units (n, 2026-12-31). Each is a count of turns
 * kept on the battle unit, one less at the start of each of your turns (newTurn.ts calls
 * wearDownFaeStatuses), and dropped at 0, like Barrier (see battle/statusEffects/barrier.ts):
 *
 * - `dustedTurns` (Fairydust, on enemies): each attack and spell they make first rolls an extra
 *   FAIRYDUST_MISS_CHANCE to miss, before the target's usual dodge.
 * - `sparkleTurns` (Sparkleshield, on herself): all damage she takes is halved, after any Barrier,
 *   but never below 1.
 * - `faeTrickTurns` (Fae trick, on herself): the first hit that would bring her to 0 HP (poison too)
 *   is dodged instead, and the trick ends.
 *
 * The turns count from the turn she uses the talent (turn 1): a 3-turn Fairydust covers the enemies'
 * turns after her turns 1, 2 and 3, and is gone at the start of turn 4.
 *
 * Only the config and types are imported here, so the battle's damage rules (barrier.ts, hitPoints.ts,
 * combat.ts) can use these without a loop of imports. Pure: no React, no timers; the miss roll uses the seeded dice.
 */
import { FAE_TALENTS, FAIRYDUST_MISS_CHANCE, SPARKLESHIELD_DAMAGE_TIMES } from '../../../config/faeTalents'
import type { SeededDice } from '../../../core/random'
import type { BattleUnit } from '../../../battle/units'

// ---------------------------------------------------------------------------
// Fairydust
// ---------------------------------------------------------------------------

/** True while the unit is covered in Fairydust. */
export const isDusted = (unit: BattleUnit): boolean => {
  return (unit.dustedTurns ?? 0) > 0
}

/** The unit freshly dusted, for Fairydust's turns (a new dusting starts them over; it doesn't stack). */
export const dusted = (unit: BattleUnit): BattleUnit => {
  return { ...unit, dustedTurns: FAE_TALENTS.fairydust.durationTurns }
}

/**
 * True when a dusted attacker's attack (or spell) misses because of the dust. The dice are only rolled
 * for a dusted attacker, so everyone else's rolls stay exactly as they were.
 */
export const dustMisses = (attacker: BattleUnit, dice: SeededDice): boolean => {
  return isDusted(attacker) && dice.next() < FAIRYDUST_MISS_CHANCE
}

// ---------------------------------------------------------------------------
// Sparkleshield
// ---------------------------------------------------------------------------

/** True while the unit's Sparkleshield is up. */
export const hasSparkleshield = (unit: BattleUnit): boolean => {
  return (unit.sparkleTurns ?? 0) > 0
}

/** The unit with a fresh Sparkleshield, for the talent's turns. */
export const sparkleshielded = (unit: BattleUnit): BattleUnit => {
  return { ...unit, sparkleTurns: FAE_TALENTS.sparkleshield.durationTurns }
}

/**
 * The damage the unit takes from a hit of `damage` (already less any Barrier), with its Sparkleshield:
 * halved, rounded down (guess), but at least 1. No damage stays none; without a Sparkleshield it's unchanged.
 */
export const sparkleDamage = (unit: BattleUnit, damage: number): number => {
  if (!hasSparkleshield(unit) || damage <= 0) return damage
  return Math.max(1, Math.floor(damage * SPARKLESHIELD_DAMAGE_TIMES))
}

// ---------------------------------------------------------------------------
// Fae trick
// ---------------------------------------------------------------------------

/** True while the unit's Fae trick is up. */
export const hasFaeTrick = (unit: BattleUnit): boolean => {
  return (unit.faeTrickTurns ?? 0) > 0
}

/** The unit with a fresh Fae trick, for the talent's turns. */
export const faeTricked = (unit: BattleUnit): BattleUnit => {
  return { ...unit, faeTrickTurns: FAE_TALENTS.faeTrick.durationTurns }
}

/** True when the unit's Fae trick turns this hit into a dodge: it's up, and the hit would bring the unit to 0 HP. */
export const faeTrickSaves = (unit: BattleUnit, damage: number): boolean => {
  return hasFaeTrick(unit) && damage > 0 && damage >= unit.hp
}

/** The unit after its Fae trick saved it: no HP lost, and the trick is over. */
export const slippedAway = (unit: BattleUnit): BattleUnit => {
  // "faeTrickTurns: _used" takes the field out; the rest of the unit is kept as `rest`.
  const { faeTrickTurns: _used, ...rest } = unit
  return rest
}

/** What the log says when the Fae trick saves the unit (n): "Vairess slips away (Fae trick)!" */
export const slipAwayLine = (unit: BattleUnit): string => {
  return `${unit.name} slips away (${FAE_TALENTS.faeTrick.name})!`
}

/** The log line for a hit of `damage` on the unit: the slip-away line when its Fae trick saves it, otherwise `hitLine`. */
export const lineForHit = (unit: BattleUnit, damage: number, hitLine: string): string => {
  return faeTrickSaves(unit, damage) ? slipAwayLine(unit) : hitLine
}

// ---------------------------------------------------------------------------
// Wearing off
// ---------------------------------------------------------------------------

/** The three counts, by their field on the unit. */
const STATUS_FIELDS = ['dustedTurns', 'sparkleTurns', 'faeTrickTurns'] as const

/** Every unit's Fae statuses one turn closer to wearing off (called at the start of each of your turns). */
export const wearDownFaeStatuses = (units: BattleUnit[]): BattleUnit[] => {
  return units.map(wearDownOne)
}

/** One unit's Fae statuses a turn shorter, each dropped once it reaches 0. A unit with none comes back as it is. */
const wearDownOne = (unit: BattleUnit): BattleUnit => {
  if (!STATUS_FIELDS.some((field) => unit[field] !== undefined)) return unit
  const worn: BattleUnit = { ...unit }
  for (const field of STATUS_FIELDS) {
    const left = (unit[field] ?? 0) - 1
    if (left > 0) worn[field] = left
    else delete worn[field]
  }
  return worn
}
