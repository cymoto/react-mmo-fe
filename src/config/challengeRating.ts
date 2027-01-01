/**
 * Challenge rating (CR): how "high level" a quest's enemies are.
 *
 * Every enemy's numbers in enemies.ts (and the boss numbers) are its stats
 * at CR 1. A quest with a higher CR makes them grow by the amounts below for
 * each CR above 1 (see src/battle/challengeRating.ts for the rule). Every
 * usual quest is CR 1; expeditions and aid quests set their own (see src/info/enemyEntries.ts). All the numbers are first guesses.
 */

/** The CR of every quest for now, and of any enemy made without one. */
export const DEFAULT_CHALLENGE_RATING = 1

/** Each CR above 1 adds this share of the CR 1 HP: 0.5 means CR 2 has 1.5 times the HP, CR 3 twice. */
export const HP_GROWTH_PER_CR = 0.5

/** Each CR above 1 adds this much to attack, spell power and miracle power (only if the enemy has any). */
export const POWER_PER_CR = 1

/** Each CR above 1 adds this much to defense and resistance, rounded down: 0.5 means +1 every 2 CR. */
export const DEFENSE_PER_CR = 0.5
