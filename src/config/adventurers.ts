/**
 * Adventurers config: hiring, levels, HP, MP and Divinity, and the temple's prices.
 * Change a number here and the whole game picks it up. Prices are in copper
 * (100 copper = 1 bronze, 100 bronze = 1 silver), written as a base number in
 * priced(...), which multiplies it by PRICE_SCALE (5, see economy.ts).
 */
import { MILLISECONDS_PER_MINUTE } from '../core/timeUnits'
import { priced } from './economy'

// --- The inn ---
/** How many adventurers the roster holds. */
export const ROSTER_SLOTS = 6
/** How many recruits the inn offers at once (n: 6, "put 6 recruits at a time into inn"). */
export const RECRUITS_PER_REFRESH = 6
/** How long until the inn rolls a new list, in milliseconds (10 minutes). */
export const INN_REFRESH_MS = 10 * MILLISECONDS_PER_MINUTE
/** Each starting stat is rolled from this lowest to this highest value. */
export const STARTING_STAT_MIN = 1
export const STARTING_STAT_MAX = 6
/** A recruit costs this much copper for each stat point they arrive with (5 x 50 = 250). */
export const COPPER_PER_STAT_POINT = priced(50)

// --- HP, MP and Divinity ---
/** Most HP: HP_BASE, plus these for each point of Toughness and Strength and each level. */
export const HP_BASE = 10
export const HP_PER_TOUGHNESS = 3
export const HP_PER_STRENGTH = 1
export const HP_PER_LEVEL = 5
/** Most MP: this much per Intelligence plus this much per Wisdom. */
export const MP_PER_INTELLIGENCE = 2
export const MP_PER_WISDOM = 1
/** Most Divinity: this much per Faith. */
export const DIVINITY_PER_FAITH = 2

// --- Levels ---
/** Experience to go from a level to the next: this many times the level. */
export const EXPERIENCE_PER_LEVEL = 100
/** Skill points each level up gives. */
export const SKILL_POINTS_PER_LEVEL = 4
/** An attribute point comes every this many levels (4, 8, 12...). */
export const ATTRIBUTE_POINT_EVERY = 4

// --- The temple and barracks ---
/** The first attribute point an adventurer buys (5 x 2,000 = 1 silver)... */
export const FIRST_ATTRIBUTE_POINT_PRICE = priced(2_000)
/** ...and each one after that costs this many times the last. */
export const ATTRIBUTE_POINT_PRICE_GROWTH = 1.5
/** A respec costs this much per level (5 x 1,000 = 50 bronze). */
export const RESPEC_PRICE_PER_LEVEL = priced(1_000)
