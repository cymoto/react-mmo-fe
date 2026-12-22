/**
 * Terrain config: how big a battle grid is and how many mountains and lakes it gets.
 * Change a number here and the whole game picks it up.
 */

/** The battle grid's size, in tiles. */
export const MAP_COLS = 8
export const MAP_ROWS = 6
/** How many columns on each side stay plains for the starting spots. */
export const SPAWN_COLUMNS = 2
/** How many mountain ranges and lakes each battle tries to place (a number from min to max)... */
export const MOUNTAIN_RANGES = { min: 1, max: 3 }
export const LAKES = { min: 0, max: 2 }
/** ...and how many tiles each one can grow to. */
export const FEATURE_SIZE = { min: 1, max: 3 }
