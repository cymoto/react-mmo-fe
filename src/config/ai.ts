/**
 * Enemy AI config: the numbers behind how enemies decide what to do in a
 * grid battle (see src/battle/ai). Change a number here and every enemy
 * picks it up. They're all first guesses.
 */

/** A coward flees once its HP is at or below this share of its max HP (1/3 = a third). */
export const FLEE_AT_HP_SHARE = 1 / 3

/** A sentry wakes up when an adventurer is this many steps away or closer. */
export const SENTRY_WAKE_STEPS = 3

/**
 * Chokepoints (see src/battle/ai/senses/chokepoints.ts): a tile only counts as a
 * narrow gap if this many of its four sides, or fewer, can be walked onto.
 * 2 means a one-tile-wide gap or corridor (walls, lakes, ice or the map edge
 * on the other sides).
 */
export const CHOKEPOINT_MAX_OPEN_SIDES = 2

/**
 * A narrow tile is only worth holding if blocking it makes an adventurer's
 * walk to a protected ally at least this many steps longer (or cuts it off).
 */
export const CHOKEPOINT_MIN_DETOUR = 2

/**
 * A shooter counts as "behind" a guardian when the guardian is this many
 * steps away from it or closer, and stands on the way from the nearest
 * adventurer to the shooter.
 */
export const BEHIND_GUARDIAN_MAX_STEPS = 2

/**
 * A skirmisher (a ranged enemy that keeps its distance) only backs away when
 * an adventurer is this close (1 = right next to it). Further away it just
 * shoots from where it stands.
 */
export const KITE_WHEN_HERO_WITHIN = 1

/**
 * A hunter (a mounted undead knight) goes after the adventurer with the lowest
 * hunt score: HP left plus this much for each point of defense (Toughness plus armor).
 * 2 means one point of defense counts like 2 HP, since each point blocks some damage
 * on every hit, and a rider needs a couple of hits to finish someone off.
 */
export const HUNTER_DEFENSE_WEIGHT = 2

/**
 * A coward that spent its turn running away, and ends it with no adventurer
 * or troop this close (in steps, ignoring walls), catches its breath and
 * gets back some HP (see src/battle/cowardRest.ts). 3 is a guess.
 */
export const COWARD_REST_SAFE_STEPS = 3

/** How much a resting coward gets back: this share of its max HP (0.1 = 10%), rounded, at least 1. */
export const COWARD_REST_HEAL = 0.1

/** An enemy healer heals an ally who is below this share of their max HP (see src/battle/ai/healing/healing.ts). A first guess. */
export const HEAL_BELOW = 0.7
