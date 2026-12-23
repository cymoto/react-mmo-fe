/**
 * Combat config: the numbers behind every hit in a grid battle.
 * Change a number here and the whole game picks it up.
 */

/** Every hit starts from this much damage, before attack and defense are counted. */
export const BASE_DAMAGE = 3
/**
 * Dodging a physical hit: each point of Agility the target has over the
 * attacker adds this much (0.05 = 5%). A target that's no quicker than the
 * attacker can't dodge at all.
 */
export const DODGE_PER_AGILITY = 0.05
/** Dodge chance never goes above this (0.5 = 50%). */
export const MAX_DODGE = 0.5
/** With no Wisdom, a hit can roll this much lower or higher (0.3 = 30%). */
export const MAX_DAMAGE_SPREAD = 0.3
/** Each point of the attacker's Wisdom takes this much off the spread (0.03 = 3%). */
export const SPREAD_CUT_PER_WISDOM = 0.03
/** Units walk this many tiles a turn... */
export const BASE_MOVE = 3
/** ...plus one more tile for every this much Agility. */
export const AGILITY_PER_EXTRA_MOVE = 5
/**
 * The parry arrow game: a row of quick-time beats, one per arrow. On each beat the
 * attacker swings again and one arrow shows; press it before its window closes.
 */
export const PARRY_ARROW_COUNT = 4
/**
 * Seconds to press each arrow once it shows, at normal fight speed. The fight
 * speed setting stretches it like the rest of the fight card (slow 1.5x, fast 0.5x).
 * (The old game gave 2.5 seconds for all four arrows seen at once, about 0.6 each;
 * seeing one at a time needs a little more.)
 */
export const PARRY_ARROW_SECONDS = 0.9
/** The shortest window an arrow ever gets, whatever the fight speed, so fast speed stays fair. */
export const PARRY_MIN_ARROW_SECONDS = 0.7
/**
 * Poison (the giant spider's bite, see src/battle/poison.ts): a poisoned unit
 * loses POISON_HP_SHARE of its most HP (0.1 = 10%, rounded, at least 1) at the
 * start of each of its side's turns, for POISON_TURNS turns. A new bite while
 * poisoned only starts the turns over (it doesn't stack).
 */
export const POISON_TURNS = 3
export const POISON_HP_SHARE = 0.1
/**
 * Slow (the ice drake's frost bite, see src/battle/slow.ts): a slowed unit walks
 * SLOW_MOVE_CUT fewer tiles (never below 0) for SLOW_TURNS of its turns after the
 * bite. A new bite while slowed only starts it over (it doesn't stack). First guesses.
 */
export const SLOW_MOVE_CUT = 2
export const SLOW_TURNS = 1
