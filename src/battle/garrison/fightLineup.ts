/**
 * The enemies of a garrison fight (an ambushed convoy or a raided village),
 * from the fight's strength: how many come, how tough they are, and which kinds.
 *
 * Strength is 1 or more, bigger is harder (the convoy's value or the village's
 * buildings decide it, elsewhere). The numbers live in src/config/fights.ts:
 * - count: BASE_ENEMIES, plus ENEMIES_PER_STRENGTH for each point above 1, at most MAX_ENEMIES
 *   (a village defense then brings RAID_ENEMY_SCALE times that, rounded up),
 * - challenge rating: 1, plus 1 for every STRENGTH_PER_CR above 1 (see challengeRating.ts),
 * - kinds: taken from the fight's list in order, going round again if more come.
 */
import { BASE_ENEMIES, ENEMIES_PER_STRENGTH, MAX_ENEMIES, STRENGTH_PER_CR } from '../../config/fights'

/** The strength as a usable number: anything below 1, or not a number at all, counts as 1. */
const usableStrength = (strength: number): number => {
  return Number.isFinite(strength) ? Math.max(1, strength) : 1
}

/** How many enemies a fight of this strength brings. */
export const fightEnemyCount = (strength: number): number => {
  const extra = Math.floor((usableStrength(strength) - 1) * ENEMIES_PER_STRENGTH)
  return Math.min(MAX_ENEMIES, BASE_ENEMIES + extra)
}

/** The enemies' challenge rating for a fight of this strength (a whole number, 1 or more). */
export const fightChallengeRating = (strength: number): number => {
  return 1 + Math.floor((usableStrength(strength) - 1) / STRENGTH_PER_CR)
}

/**
 * Which enemy kinds come to a fight of this strength: `pool` in order, round again if more are needed.
 * `scale` brings that many times the usual count, rounded up (a village defense brings 1.5x, RAID_ENEMY_SCALE).
 */
export const fightLineup = (pool: readonly string[], strength: number, scale = 1): string[] => {
  // An empty pool has nothing to take from (and `index % 0` would be NaN), so nobody comes.
  if (pool.length === 0) return []
  const count = Math.ceil(fightEnemyCount(strength) * scale)
  return Array.from({ length: count }, (_, index) => pool[index % pool.length])
}
