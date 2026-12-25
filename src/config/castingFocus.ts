/**
 * Casting focus config: how weak a hero's spells and miracles are without the right weapon.
 *
 * A hero holding an oak staff casts spells at full strength, and one holding a holy
 * mace casts miracles at full strength (each weapon's `focus` in weapons.ts says which).
 * Anyone else's damage spells and heals are multiplied by this share, rounded, and
 * never below 1. Spells that hurt or heal nobody (Barrier, Haste, Ice Wall,
 * Determination, Revive) work the same either way.
 *
 * Only heroes are affected: enemies and garrison troops have no gear choices, so
 * they always cast at full strength. The rules are in src/battle/magic/castingFocus.ts.
 */

/** The share of a damage spell's or heal's amount a hero keeps without the right weapon. 0.25 = a quarter. A first guess to tune. */
export const UNFOCUSED_POWER_SHARE = 0.25
