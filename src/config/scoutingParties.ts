/**
 * Scouting parties config (n, 2026-12-31): instead of going on an expedition yourself, send a few
 * heroes (never your own character) to do it. Nobody plays it: when they get back, one seeded roll
 * against their chance says how it went. The rules are in src/quests/expeditions/scouting/.
 *
 * n's numbers are marked "n"; every number is easy to dial up or down here.
 */
// ---------------------------------------------------------------------------
// Who goes, and how many parties
// ---------------------------------------------------------------------------

/** The fewest heroes a scouting party can have (n: 1 to 8). */
export const SCOUTING_PARTY_MIN = 1
/** The most heroes a scouting party can have (n: 1 to 8). */
export const SCOUTING_PARTY_MAX = 8
/** How many scouting parties can be out at the same time (n: 3, was 2). Worn out heroes back home don't count. */
export const SCOUTING_PARTIES_AT_ONCE = 3

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

/** One minute, in milliseconds (the game's clocks count in milliseconds). */
const MINUTE_MS = 60_000

/** How long a scouting party is away for each stop of its expedition (n: 10 minutes). Must stay above 0. */
export const SCOUTING_MS_PER_STOP = 10 * MINUTE_MS
/** How long the heroes of a failed party rest before they can go anywhere again (n: worn out for 30 minutes). */
export const SCOUTING_WORN_OUT_MS = 30 * MINUTE_MS

// ---------------------------------------------------------------------------
// The success chance
// ---------------------------------------------------------------------------

/** Each level of a hero is worth this much power (n: level x 2). */
export const POWER_PER_LEVEL = 2
/** Each gear point (attack, armor, spell power and miracle power bonuses, amulet stat points, unique gear bonuses) is worth this much power (n: 1). */
export const POWER_PER_GEAR_POINT = 1

/**
 * The power a party needs is this x the challenge rating x the stops (n: 8 x CR x stops).
 * The challenge rating is the card's risk's, from "risks" in src/quests/kinds/data/expeditions.json (n: Low 1, Medium 2, High 3).
 */
export const POWER_NEEDED_PER_CR_STOP = 8

/** The party's power over the power needed is worth this share of the chance (n: 0.6, so being exactly as strong as needed is 60%). */
export const POWER_SHARE_OF_CHANCE = 0.6
/** Each usable kind of supply sent adds up to this much chance, once "enough" of it goes (n: up to 10% each). */
export const SUPPLY_BONUS_PER_KIND = 0.1
/** The chance is never below this (n: 5%)... */
export const SCOUTING_CHANCE_MIN = 0.05
/** ...or above this (n: 95%). */
export const SCOUTING_CHANCE_MAX = 0.95

// ---------------------------------------------------------------------------
// "Enough" supplies, for each stop
// ---------------------------------------------------------------------------

/** Arrows for each stop, for each hero with a bow or crossbow (n: 5). */
export const ARROWS_PER_STOP_PER_ARCHER = 5
/** Gunpowder for each stop, for each hero with a musket or pistols (n: 5). */
export const GUNPOWDER_PER_STOP_PER_GUN = 5
/** Gunpowder for each stop, for each hero with a mortar (n: 25). */
export const GUNPOWDER_PER_STOP_PER_MORTAR = 25
/** Magic crystals for each stop, for each hero who knows a spell (n: 10). Vairess's Fae talents need none. */
export const CRYSTALS_PER_STOP_PER_CASTER = 10
/** Reverence for each stop, for each hero who knows a miracle (n: 10). */
export const REVERENCE_PER_STOP_PER_PRIEST = 10
/** Food for each stop, for every hero (n: 2). */
export const FOOD_PER_STOP_PER_HERO = 2
/** Medicine for each stop, for every hero (n: 1). */
export const MEDICINE_PER_STOP_PER_HERO = 1

// ---------------------------------------------------------------------------
// How it went
// ---------------------------------------------------------------------------

/** A roll that misses the chance by this much or less is a close call (n: 15 points, 0.15). */
export const CLOSE_CALL_MARGIN = 0.15
/** A success brings home this share of the card's haul (n: 75%)... */
export const SUCCESS_HAUL_SHARE = 0.75
/** ...and a close call this share (n: 35%). A failure brings nothing. */
export const CLOSE_CALL_HAUL_SHARE = 0.35
/**
 * A close call gives this share of the full experience (n: half). A success gives it all, a failure none.
 * The full experience is "experiencePerStop" in expeditions.json for each stop (n: 40), as for a trip you lead.
 */
export const CLOSE_CALL_EXPERIENCE_SHARE = 0.5

/** The Mail keeps this many scouting letters; an older one goes when a new one comes (guess: 10). */
export const SCOUTING_LETTERS_KEPT = 10
