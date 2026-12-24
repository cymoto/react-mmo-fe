/**
 * Lich config: the numbers behind the Lich of Ehramast, the boss who raises the dead.
 *
 * On each of its turns the lich raises thralls (weak, shambling corpses, see
 * `thrall` in src/config/enemies.ts) on open tiles around it (see
 * src/battle/summon.ts). A new thrall acts from the next enemy turn.
 *
 * Every number here is a first guess, easy to change.
 */

/** The kind of enemy the lich raises (its id in ENEMIES, src/config/enemies.ts). */
export const THRALL_KIND = 'thrall'

/** How many thralls the lich raises on each of its turns (n asked for 2). */
export const THRALLS_PER_TURN = 2

/**
 * The most thralls that can stand on the board at once (counting the ones that
 * came with the lich as minions). Once that many are up, the lich raises no more
 * until some fall, so the board can't fill up. A guess.
 */
export const MAX_LIVING_THRALLS = 6

/**
 * How far from the lich a thrall can rise, in steps. It takes the open tiles right
 * next to it first, then the ones further out; with no open tile this close, none rise. A guess.
 */
export const SUMMON_REACH = 2
