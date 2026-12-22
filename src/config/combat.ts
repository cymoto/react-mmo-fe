/**
 * Combat config: the numbers behind every hit in a grid battle.
 * Change a number here and the whole game picks it up.
 */

/** Every hit starts from this much damage, before attack and defense are counted. */
export const BASE_DAMAGE = 3
/** Each point of the target's Agility adds this to its dodge chance (0.03 = 3%). */
export const DODGE_PER_AGILITY = 0.03
/** Dodge chance never goes above this (0.3 = 30%). */
export const MAX_DODGE = 0.3
/** With no Wisdom, a hit can roll this much lower or higher (0.3 = 30%). */
export const MAX_DAMAGE_SPREAD = 0.3
/** Each point of the attacker's Wisdom takes this much off the spread (0.03 = 3%). */
export const SPREAD_CUT_PER_WISDOM = 0.03
/** Units walk this many tiles a turn... */
export const BASE_MOVE = 3
/** ...plus one more tile for every this much Agility. */
export const AGILITY_PER_EXTRA_MOVE = 5
/** The parry arrow game: how many arrows to press, and how many seconds you get. */
export const PARRY_ARROW_COUNT = 4
export const PARRY_SECONDS = 2.5
