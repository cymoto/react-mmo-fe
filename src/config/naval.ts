/**
 * Naval combat config: every number the sea battles use (src/naval/).
 * Change a number here and the naval rules and screen pick it up.
 *
 * Numbers n gave: cannons reach 5 tiles, each rifleman has a 50% chance to kill.
 * Every other number here is a guess (marked "guess") until n says otherwise.
 * Each kind of ship's hull, moves and cannons, the crew rule (SAILORS_TO_SAIL) and the
 * wall cannons' numbers live in port.ts, beside the rest of the port.
 */
import type { ShipKind } from './port'

/**
 * How big the sea is, in tiles. n asked for twice as many squares as the old 16 x 10 (160 tiles);
 * 23 x 14 is 322 tiles, the nearest whole-tile size that keeps the old shape (about 8 wide to 5 tall).
 * The most wall cannons the port can build is SEA_ROWS (one a row of the beach wall in a raid).
 */
export const SEA_COLS = 23
export const SEA_ROWS = 14
/** How many rocks each sea gets, a number from min to max (guess: doubled with the sea, from 3 to 7). Rocks block ships. */
export const SEA_ROCKS = { min: 6, max: 14 }
/** How many columns on each side stay open water, for the starting spots (guess). */
export const SEA_START_COLUMNS = 3

/**
 * The kind a ship is when nobody said (the playground's ships, and battles saved before
 * ships had kinds): the player's are Escorts, the enemy's Skirmishers (guess). A ship sails
 * as many tiles a turn as its kind's `move`, and can split them up: sail some, fire, sail on
 * with the rest (n).
 */
export const DEFAULT_SHIP_KIND: Record<'player' | 'enemy', ShipKind> = { player: 'escort', enemy: 'skirmisher' }
/**
 * Whether a ship can sail straight back the way it was going in one step (guess: no).
 * Ships can't turn in place (n), so a ship that wants to turn around has to sail round in a curve.
 */
export const SHIP_CAN_REVERSE = false

/**
 * How long a ship takes to glide from one tile to the next when the screen plays its sailing back,
 * in milliseconds at normal fight speed (guess). The Settings fight speed stretches or squeezes it,
 * like the other battle animations, and with "reduce motion" turned on the ship just appears at the end.
 * A Skiff sailing its whole move takes its moves times this.
 */
export const SAIL_MS_PER_TILE = 180

/**
 * When each cannonball of a broadside lands, as the screen plays it back (milliseconds at normal
 * fight speed; the Settings fight speed stretches or squeezes them). Each ball flies for
 * BALL_FLIGHT_MS, and each cannon fires BALL_GAP_MS after the one before, so ball 1 lands at
 * BALL_FLIGHT_MS, ball 2 at BALL_FLIGHT_MS + BALL_GAP_MS, and so on. The target's hull bar drops
 * a step as each ball that hits lands (n), not when the broadside is fired (guesses).
 */
export const BALL_FLIGHT_MS = 450
export const BALL_GAP_MS = 120
/** How long a ball's splash or hit shows after it lands (ms at normal fight speed). */
export const IMPACT_MS = 450
/** How long a broadside's damage line stays up after the last ball lands (ms at normal fight speed). */
export const SHOT_LINGER_MS = 500
/** How long the rifle card stays up when nobody shoots back (ms at normal fight speed; it closes sooner than one with a reply). */
export const RIFLE_NO_REPLY_CLOSE_MS = 1800
/** How long the boarding banner shows (ms at normal fight speed); it shows the result halfway through. */
export const BOARDING_MS = 1600

/**
 * The course arrow's colours (see courseLook.ts): each step of the arrow is coloured by how much of
 * the ship's moves for the turn it has used by then (moves sailed earlier this turn count too).
 * Green while it has used up to this share of them (n: half), yellow after that...
 */
export const COURSE_GREEN_SHARE = 0.5
/** ...and red on this many of the last moves (n: the last one). */
export const COURSE_RED_LAST_MOVES = 1

/** How many tiles out to the side a broadside reaches (n: 5). */
export const CANNON_RANGE = 5
/**
 * How far ahead or behind (along the ship's length) a target can be and still be "beside" the ship,
 * so a broadside covers a band 3 tiles wide and 5 tiles out (guess).
 */
export const CANNON_SPREAD = 1
/** The chance each cannon hits (0.6 = 60%) (guess). */
export const CANNON_HIT_CHANCE = 0.6
/** Hull points each cannonball that hits knocks off (guess). */
export const CANNON_DAMAGE = 2

/**
 * How close two ships must be for riflemen to shoot, counted in straight steps
 * (up, down, left, right; a diagonal tile is 2 steps away). n: 1 = only right
 * next to each other, sharing a side, never diagonally.
 */
export const RIFLE_RANGE = 1
/** The chance each rifleman's shot kills one man on the other ship (n: 50%, configurable). */
export const RIFLE_KILL_CHANCE = 0.5

/** How close two ships must be to board: 1 = side by side, next tile over (guess). */
export const BOARDING_RANGE = 1
/** Boarding's chance with the same number of riflemen on both ships (guess). */
export const BOARDING_BASE_CHANCE = 0.5
/** Added to that chance for each rifleman the boarders have more than the defenders (taken off for each one fewer) (guess). */
export const BOARDING_CHANCE_PER_RIFLEMAN = 0.1
/** Boarding's chance never goes below or above these (guess). */
export const BOARDING_MIN_CHANCE = 0.05
export const BOARDING_MAX_CHANCE = 0.95
/**
 * What a captured ship keeps when a boarding wins (n asked for these).
 * Riflemen: at most this many of the boarders go aboard, and only if the ship had a rifleman before (n: 1).
 */
export const CAPTURED_MAX_RIFLEMEN = 1
/** Sailors: the captured ship keeps at most this many, if it had that many before (n: 2). */
export const CAPTURED_MAX_CREW = 2
/** Hull: the captured ship keeps this share of the hull it had when boarded, rounded up, never below 1 (n: 50% less). */
export const CAPTURED_HULL_SHARE = 0.5
/** The enemy only tries boarding when its chance is at least this (guess). */
export const AI_BOARDING_MIN_CHANCE = 0.6

/**
 * The playground's setup form (guesses). Each ship's riflemen and crew go only as high as its
 * kind holds (maxRiflemen / maxCrew in port.ts SHIP_KINDS). A new ship, or one given a new kind,
 * starts full: as many riflemen and crew as its kind holds (n).
 * MAX_RIFLEMEN and MAX_CREW only set how long the ship panel's Crew and Riflemen bars are.
 */
export const MAX_SHIPS_PER_SIDE = 4
export const MAX_RIFLEMEN = 12
export const MAX_CREW = 16
/**
 * How many wall cannons line the beach wall in the playground's naval raid. n: "just default to have
 * max cannons", so it's the most the port can build, SEA_ROWS (one a row). Turn it down for an easier raid.
 */
export const PLAYGROUND_RAID_WALL_CANNONS = SEA_ROWS
/**
 * The most times one enemy ship goes round "sail, then fire what bears" in a turn (guess).
 * Each round that does anything sails or fires something, so 2 broadsides + rifles + a last sail fits easily.
 */
export const AI_MAX_ROUNDS = 6
/** How much the enemy values a boarding it might win, next to the damage it could do with guns (guess: more than any broadside). */
export const AI_BOARDING_SCORE = 10
