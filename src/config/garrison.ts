/**
 * Garrison config: hiring troops, upgrading a garrison, troop upkeep, and
 * how raids and ambushes go for villages and convoys with troops.
 * Change a number here and the whole game picks it up.
 *
 * Every number here is a first guess, to be tuned once it's been played.
 * (Troops' battle stats are in troopStats.ts; the names of the troop kinds in troops.ts.)
 */
import { SECONDS_PER_HOUR } from '../core/timeUnits'
import { TROOP_KINDS, type TroopCounts, type TroopKind } from './troops'
import { priced } from './economy'

// --- Hiring troops ---
/** What one troop of each kind costs to hire, in copper (paid once; 100 copper = 1 bronze). priced(...) makes it PRICE_SCALE (5) times the base number. */
export const TROOP_PRICES: Record<TroopKind, number> = {
  rifleman: priced(3_000),
  guard: priced(2_500),
  mortarman: priced(5_000),
  priest: priced(4_000),
  // The pirate mercenary is the dearest: a hired brute with a great hammer that hits harder than any troop (5 x 8,000 = 4 silver).
  pirate: priced(8_000),
}
/** A garrison has room for this many troops at level 1... */
export const TROOP_CAP_BASE = 8
/** ...and this many more for every level above 1 (so level 3 holds 8 + 4 + 4 = 16). */
export const TROOP_CAP_PER_LEVEL = 4

// --- Upkeep ---
/** Every troop costs this much copper a day to keep, at home or out with a convoy. It's charged a bit at a time as time passes (5 x 1 = 5 copper). */
export const TROOP_UPKEEP_PER_DAY = priced(1)
/** How long a day is, in seconds (24 hours on the game's clock). */
export const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR

// --- Garrison levels ---
/** A garrison starts at this level when it's built... */
export const GARRISON_START_LEVEL = 1
/** ...and can be upgraded up to this level. */
export const GARRISON_MAX_LEVEL = 10
/** Going from level 1 to 2 costs this much copper (5 x 20,000 = 10 silver)... */
export const GARRISON_LEVEL_FIRST_PRICE = priced(20_000)
/** ...and each level after that costs this many times the last (2 = double: 100,000, 200,000, 400,000...). */
export const GARRISON_LEVEL_PRICE_GROWTH = 2

// --- Raids ---
/**
 * Each garrison level keeps this share of the raid chance, for the village
 * and for its convoys on the road (0.8 = cuts it by a fifth per level, so
 * level 2 leaves 0.8 x 0.8 = 64% of the chance). No garrison, no cut.
 */
export const GARRISON_LEVEL_RAID_KEEP = 0.8

// --- Beating off a village raid without a battle (auto-defense) ---
/** Each troop at home adds this much to the village's chance (0.06 = 6%) of beating off a raid by itself... */
export const AUTO_DEFENSE_PER_TROOP: Record<TroopKind, number> = {
  rifleman: 0.06,
  guard: 0.07,
  mortarman: 0.08,
  priest: 0.04,
  // The pirate scares raiders off best of all: a huge, shirtless brute with a hammer at the gate (10% each).
  pirate: 0.1,
}
/** ...then each garrison level above 1 makes the troops' share this much bigger (0.1 = 10% more per level)... */
export const AUTO_DEFENSE_PER_LEVEL = 0.1
/** ...and the chance never goes above this (0.9 = 90%), so there's always some risk of a battle. */
export const AUTO_DEFENSE_MAX = 0.9

// --- How strong the enemies are in an ambush or a village defense ---
// "Strength" is one number from 1 up that the battle uses to size the enemies (more and tougher as it grows).
/** An ambush's strength is 1, plus 1 for every this much copper the convoy's load is worth (see RESOURCE_VALUES in mail.ts)... */
export const AMBUSH_COPPER_PER_STRENGTH = 2_000
/** ...and a village defense's strength is 1, plus this much for every building in the village. */
export const DEFENSE_STRENGTH_PER_BUILDING = 0.5
/** Neither goes above this, so a huge convoy or town still gets a fight that can be won. */
export const FIGHT_STRENGTH_MAX = 10

/**
 * How many of each troop ride with every convoy in a new village: 1 of each kind
 * (n: "default to sending 1 of each soldier type with each convoy"). A convoy only takes
 * what's at home, so a village missing a kind sends what it has. The player can change it per village.
 */
export const DEFAULT_ESCORT: Readonly<TroopCounts> = Object.fromEntries(TROOP_KINDS.map((kind) => [kind, 1])) as TroopCounts
