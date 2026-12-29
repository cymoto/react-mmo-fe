/**
 * Attack preview config: on the enemy turn of a land (grid) battle, just before an
 * enemy's fight card opens, the board first shows what it is about to do
 * (src/ui/battle/board/attackPreview.ts, played by usePlayback.ts):
 * 1. the tiles it can reach from where it now stands, tinted red (green for a heal
 *    or other help on its own side), for PREVIEW_RANGE_MS;
 * 2. then the tile of whoever it targets (the whole area for an attack that hits an
 *    area, like the dragon's flame breath) flashes PREVIEW_FLASH_COUNT times: on for
 *    PREVIEW_FLASH_ON_MS, off for PREVIEW_FLASH_OFF_MS;
 * 3. then the fight card opens.
 * With the computer's reduce-motion setting on, the preview is skipped.
 * All times are milliseconds. n asked for "about half a second" of range and three quick flashes.
 */

/** How long the enemy's range shows before the flashes start (n: about half a second). */
export const PREVIEW_RANGE_MS = 500

/** How many times the target's tile flashes (n: three). */
export const PREVIEW_FLASH_COUNT = 3

/** How long each flash is lit (a first guess: quick, but long enough to see). */
export const PREVIEW_FLASH_ON_MS = 120

/** The gap between flashes, and after the last one before the card opens (a first guess). */
export const PREVIEW_FLASH_OFF_MS = 100
