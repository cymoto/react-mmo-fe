/**
 * Screen timings config: how often the page does its background jobs, and how long some of its
 * small animations take, in milliseconds. These only change how the page looks and when it
 * saves, never the game's rules. Change a number here and the screens pick it up.
 *
 * (The land battle's moves are timed in battleTimings.ts, the sea battle's cannonballs and
 * boarding in naval.ts, and the enemy attack preview in attackPreview.ts.)
 */

// ---------------------------------------------------------------------------
// Background jobs (src/ui/useGame.ts and src/ui/saving/useCloudSave.ts)
// ---------------------------------------------------------------------------

/** How often the page checks the clock and pays income. Shorter than a second so the counter never looks late. */
export const TICK_EVERY_MS = 250

/** How often the game is saved to the browser (and once more when the tab is closed). */
export const SAVE_EVERY_MS = 10_000

/** How often the game syncs online (picks up gifts, then saves) while signed in. */
export const UPLOAD_EVERY_MS = 30_000

// ---------------------------------------------------------------------------
// Sprite loops
// ---------------------------------------------------------------------------

/** How long one loop of an idle or walk row takes (4 frames), unless the drawing asks for its own time (SpriteFigure.tsx). */
export const SPRITE_LOOP_MS = 800

/** How long one loop of an effect takes on the Info tab's Animations page: slower than in a fight, so it's easy to watch. */
export const ANIMATIONS_PAGE_EFFECT_LOOP_MS = 600

/** How long Penelope's broken Bodyguard chain takes to snap apart and fade (GuardChains.tsx). Keep it in step with the chain-snap animations in guardChains.css. */
export const CHAIN_SNAP_MS = 700

// ---------------------------------------------------------------------------
// The sea battle's rifle card (src/ui/naval/playback/RifleCard.tsx), at normal fight speed
// ---------------------------------------------------------------------------

/** The rifle card's beats: the attackers fire, their targets fall, the survivors fire back, they fall, the card closes. */
export const RIFLE_BEATS_MS = { attackersFire: 600, defendersFall: 900, replyFire: 1600, attackersFall: 1900, close: 2700 }

/** How long a deck's muzzle flash shows when it fires. */
export const RIFLE_FLASH_MS = 300
