/**
 * Dragon config: the numbers behind Naeruhn, the dragon boss.
 *
 * Naeruhn has two attacks:
 * - claws: a normal melee hit on one hero next to it (its `attack` in BOSSES, src/config/enemies.ts),
 * - flame breath: fire over a square of tiles right next to it, burning every
 *   hero in the square (see src/battle/flameBreath.ts). Fire is magic damage:
 *   its spell power against each hero's resistance, and it can't be dodged.
 *
 * Every number here is a first guess, easy to change.
 */

/** How many tiles wide and deep the flame breath's square is (3 means a 3 x 3 square). */
export const FLAME_BREATH_SIZE = 3

/**
 * The dragon only breathes fire when the square would catch at least this many heroes.
 * With fewer, it uses its claws instead (see src/battle/ai/choices/biggestGroup.ts).
 */
export const FLAME_BREATH_MIN_TARGETS = 2
