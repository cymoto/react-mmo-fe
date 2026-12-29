/**
 * Challenge rating (CR): an enemy's stats for a quest of a given CR.
 *
 * An enemy's stat block in enemies.ts is how it is at CR 1. Each CR above 1:
 * - adds HP_GROWTH_PER_CR of its CR 1 HP (half: CR 2 has 1.5 times the HP),
 * - adds POWER_PER_CR to each kind of power it has (attack, spell power,
 *   miracle power; a wizard with no attack doesn't start hitting with a stick),
 * - adds DEFENSE_PER_CR to defense and resistance, rounded down (+1 every 2 CR).
 * How it moves, how far it reaches, how it dodges and how its AI behaves stay
 * the same: a higher CR makes the same enemy tougher, not a different one.
 *
 * At CR 1 nothing changes. The numbers live in src/config/challengeRating.ts.
 */
import { DEFENSE_PER_CR, HP_GROWTH_PER_CR, POWER_PER_CR } from '../../config/challengeRating'
import type { EnemyStats } from './enemies'

/** The enemy's stats at this CR (anything that isn't a whole number of 1 or more counts as CR 1). */
export const atChallengeRating = (stats: EnemyStats, challengeRating: number): EnemyStats => {
  const stepsAbove1 = isChallengeRating(challengeRating) ? challengeRating - 1 : 0
  if (stepsAbove1 === 0) return stats
  return {
    ...stats,
    hp: grownHp(stats.hp, stepsAbove1),
    attack: grownPower(stats.attack, stepsAbove1),
    spellPower: grownPower(stats.spellPower, stepsAbove1),
    miraclePower: grownPower(stats.miraclePower, stepsAbove1),
    defense: grownDefense(stats.defense, stepsAbove1),
    resistance: grownDefense(stats.resistance, stepsAbove1),
  }
}

/** True for a usable CR: a whole number of 1 or more (saves are plain data, so the rules check). */
export const isChallengeRating = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
}

/** The CR 1 HP plus a share of it for each step above CR 1, rounded. */
const grownHp = (hp: number, steps: number): number => {
  return Math.round(hp * (1 + HP_GROWTH_PER_CR * steps))
}

/** A kind of power the enemy has grows; one it doesn't have (0) stays 0. */
const grownPower = (power: number, steps: number): number => {
  return power > 0 ? power + POWER_PER_CR * steps : power
}

/** Defense or resistance, grown by a share per step, rounded down. */
const grownDefense = (defense: number, steps: number): number => {
  return defense + Math.floor(DEFENSE_PER_CR * steps)
}
