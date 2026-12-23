/**
 * Terrain config: how big a battle grid is, how many mountains, lakes and forests it gets,
 * and what forests do.
 * Change a number here and the whole game picks it up.
 */

/** The battle grid's size, in tiles: 10 x 6 = 60 tiles (it was 8 x 6 = 48; n asked for 25% more). */
export const MAP_COLS = 10
export const MAP_ROWS = 6
/** How many columns on each side stay plains for the starting spots. */
export const SPAWN_COLUMNS = 2
/** How many mountain ranges and lakes each battle tries to place (a number from min to max)... */
export const MOUNTAIN_RANGES = { min: 1, max: 3 }
export const LAKES = { min: 0, max: 2 }
/** How many forests each battle tries to place (a number from min to max). */
export const FORESTS = { min: 1, max: 3 }
/** ...and how many tiles each one can grow to. */
export const FEATURE_SIZE = { min: 1, max: 3 }
/** Standing in a forest adds this to the chance of dodging a physical hit (0.2 = 20% more). */
export const FOREST_DODGE = 0.2
