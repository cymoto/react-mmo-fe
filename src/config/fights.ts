/**
 * Fights config: the battles garrison troops fight (see src/battle/fightSetups.ts):
 * - an ambush, when a convoy is attacked on the road: the cart in the middle,
 *   the troops around it, and enemies coming from every edge of the map;
 * - a defense, when a village is attacked: the troops behind a wall on the
 *   left, and enemies coming from the right who must break a gate door to get in.
 *
 * The other parts of the game give a fight a "strength" (1 or more; bigger
 * is harder): from the convoy's value for an ambush, from how many buildings
 * the village has for a defense. The numbers below turn strength into how
 * many enemies come, how tough they are (their challenge rating, see
 * src/battle/challengeRating.ts) and which kinds. All first guesses.
 */
import type { Supplies } from '../map/resources'

// --- The cart and the doors ---
/** The convoy's cart: lose it and the ambush is lost. (30 until n asked for more HP; 60 is a first guess.) */
export const CART_HP = 60
/**
 * Every hit on the cart spills this share of what's left of each resource it carries
 * (n: "everytime it's attacked it loses 5% of the supplies it holds"): 0.05 = 5%. Two hits
 * leave 95% of 95%. The loss is taken off the convoy's load when the ambush is won.
 */
export const CART_LOAD_LOSS_PER_HIT = 0.05
/** The cart's wooden sides take this much off each physical hit. */
export const CART_DEFENSE = 2
/** Each gate door (n: "each door hp 10"). */
export const DOOR_HP = 10
/** Each door's planks take this much off each physical hit, so a plain bandit needs about 3 hits. */
export const DOOR_DEFENSE = 2

// --- How strength turns into enemies ---
/** How many enemies a strength 1 fight brings. */
export const BASE_ENEMIES = 3
/** Each point of strength above 1 brings this many more enemies (rounded down)... */
export const ENEMIES_PER_STRENGTH = 1
/** ...up to this many. Past it, a stronger fight only makes them tougher. */
export const MAX_ENEMIES = 10
/**
 * A village defense brings this many times the enemies an ambush of the same strength
 * would, rounded up (n: "make 1.5x more enemies appear"), so 3 become 5 and the most, 10, becomes 15.
 */
export const RAID_ENEMY_SCALE = 1.5
/** Every this much strength above 1 adds 1 to the enemies' challenge rating: strength 3 is CR 2, strength 5 CR 3. */
export const STRENGTH_PER_CR = 2

/**
 * Which enemy kinds come, in order (the list goes round again if more come).
 * Bandits, as these are people robbing a convoy or a village (see src/config/enemies.ts).
 * Kept free of guardians (they would hold the gate instead of breaking it) and of
 * monsters with odd abilities, so the fight is about the cart and the doors.
 */
export const AMBUSH_ENEMIES = ['bandit', 'bandit_archer', 'bandit', 'bandit_brute', 'bandit_musketeer']
export const RAID_ENEMIES = ['bandit', 'bandit_brute', 'bandit_archer', 'bandit', 'bandit_musketeer']

// --- The maps ---
/** The ambush map's size, in tiles: 20 x 12 = 240. (It was 10 x 6, then 15 x 8 = 120, then twice that: n asked for 2x both times.) */
export const AMBUSH_MAP_COLS = 20
export const AMBUSH_MAP_ROWS = 12
/** The village (gate) map's size, in tiles: 15 x 8 = 120. (It was 10 x 6 = 60, then twice that: n asked for 2x the tiles.) */
export const VILLAGE_MAP_COLS = 15
export const VILLAGE_MAP_ROWS = 8
/**
 * Where the convoy's cart stands in an ambush: the middle of the map.
 * Worked out from the size (on a 20 x 12 map: column 9, row 5), so it stays in the middle if the size changes.
 */
export const CART_TILE = { x: Math.floor((AMBUSH_MAP_COLS - 1) / 2), y: Math.floor((AMBUSH_MAP_ROWS - 1) / 2) }
/** How many forests an ambush map gets (a number from min to max). They never block anyone. (Doubled with the map.) */
export const AMBUSH_FORESTS = { min: 4, max: 12 }
/** The column the village wall runs down in a defense (0 is the first column). The troops start left of it. */
export const WALL_COLUMN = 3
/** The two rows of the wall that are the gate, one door each: the middle two of the village map's rows (3 and 4 of 8). */
export const GATE_ROWS = [VILLAGE_MAP_ROWS / 2 - 1, VILLAGE_MAP_ROWS / 2]
/** The enemies start in this many columns on the right in a defense. */
export const RAID_SPAWN_COLUMNS = 3

// --- Supplies ---
/**
 * Troops bring what they need: a fight's battle gets this much of every supply,
 * so riflemen, mortarmen and priests never run dry (the village pays nothing for it).
 */
export const FIGHT_SUPPLY_AMOUNT = 999

/** A fresh copy of the supplies every fight starts with. */
export function fightSupplies(): Supplies {
  return { gunpowder: FIGHT_SUPPLY_AMOUNT, arrows: FIGHT_SUPPLY_AMOUNT, reverence: FIGHT_SUPPLY_AMOUNT, crystals: FIGHT_SUPPLY_AMOUNT }
}
