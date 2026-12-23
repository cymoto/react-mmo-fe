/**
 * Terrain config: how big a battle grid is, how many mountains, lakes and forests it gets,
 * and what forests do.
 * Change a number here and the whole game picks it up.
 */

/**
 * A quest battle's grid size, in tiles: 20 x 12 = 240 tiles. (It was 8 x 6, then
 * 10 x 6 = 60 when n asked for 25% more, then 4 times that when n asked for 4x.)
 * The garrison fights' maps have their own sizes, in src/config/fights.ts.
 */
export const MAP_COLS = 20
export const MAP_ROWS = 12
/** How many columns on each side stay plains for the starting spots. */
export const SPAWN_COLUMNS = 2
/** How many mountain ranges and lakes each battle tries to place (a number from min to max)... */
// (4 times what the 10 x 6 grid had, so the bigger grid is just as busy.)
export const MOUNTAIN_RANGES = { min: 4, max: 12 }
export const LAKES = { min: 0, max: 8 }
/** How many forests each battle tries to place (a number from min to max). */
export const FORESTS = { min: 4, max: 12 }
/** ...and how many tiles each one can grow to. */
export const FEATURE_SIZE = { min: 1, max: 3 }
/** Standing in a forest adds this to the chance of dodging a physical hit (0.2 = 20% more). */
export const FOREST_DODGE = 0.2
