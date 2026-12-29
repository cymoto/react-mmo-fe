/**
 * Strike game config: the little game an adventurer plays to make a melee
 * attack (any weapon whose attack reaches only the next tile: swords, axes,
 * maces, daggers, the lance...).
 * Change a number here and the whole game picks it up.
 *
 * A card pops up with the attacker on the left and the target on the right.
 * Under them is a bar: green in the middle, yellow either side of that, red
 * at both ends. A marker wanders left and right along the bar in a restless,
 * random-looking way. The player can push it with A / D or the left / right
 * arrows (STRIKE_KEY_PUSH, at the bottom) and presses Space or Enter (or clicks / taps) once
 * to stop it:
 * - stopped in the green: the hardest hit,
 * - in the yellow: a middling hit,
 * - in the red (or not stopped before the time runs out): a weak hit.
 * The hit always lands (it still rolls for a dodge as usual); only its damage changes.
 *
 * Places on the bar are measured from -1 (the left end) to 1 (the right
 * end), with 0 in the middle. The screen sends where the marker stopped, and
 * the rules (battle/strikeAttempt.ts) judge it with these numbers.
 *
 * A tough, strong fighter has a calmer marker: it wanders slower and jitters
 * less (see "Calmer hands" below). The Determination miracle calms it more
 * (see src/config/miracles.ts).
 *
 * Every number here is a first guess, easy to change.
 */
import { KEY_PUSH_EASE_IN_SECONDS, KEY_PUSH_EASE_OUT_SECONDS } from './aimerKeys'

// ---------------------------------------------------------------------------
// The zones and what they do
// ---------------------------------------------------------------------------

/** The green zone reaches this far either side of the middle (0.2 = a fifth of the way to each end, a tenth of the bar). */
export const GREEN_HALF_WIDTH = 0.2

/** The yellow zone reaches this far either side of the middle (past the green). Further out than this is red. */
export const YELLOW_HALF_WIDTH = 0.55

/** A strike stopped in the green: its damage is multiplied by this (1.25 = a quarter more). */
export const GREEN_POWER = 1.25

/** A strike stopped in the yellow: its damage is multiplied by this. */
export const YELLOW_POWER = 0.8

/** A strike stopped in the red (or never stopped): its damage is multiplied by this. Damage never drops below 1. */
export const RED_POWER = 0.3

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

/** How long the player has to stop the marker, at normal fight speed (the fight speed setting stretches it). Not stopped by then, it's a red hit. */
export const STRIKE_TIME_MS = 4000

/** How long the card shows "Great hit!", "Hit" or "Weak hit..." before the strike goes to the rules, at normal fight speed. */
export const STRIKE_RESULT_MS = 600

// ---------------------------------------------------------------------------
// How the marker wanders
// ---------------------------------------------------------------------------

/**
 * The marker's path: a few waves added together, like the aiming game's
 * crosshair (see src/ui/battle/minigames/strike/strikeSlider.ts). A big slow sweep from side
 * to side, a middling wobble and a small quick jitter. `share` is how much of
 * the bar each one covers (they add up to 1) and `perSecond` how many times a
 * second it swings back and forth, at normal speed. The jitter waves are the
 * ones a calm fighter loses most of (see `calmable`).
 */
export const SLIDER_WAVES = [
  { share: 0.6, perSecond: 0.55, calmable: false },
  { share: 0.25, perSecond: 1.4, calmable: true },
  { share: 0.15, perSecond: 3.2, calmable: true },
] as const

/**
 * How far the marker can wander from the middle, as a share of the bar's
 * half-width. A little over 1 so it can reach the very ends (it's kept on
 * the bar, see strikeSlider.ts).
 */
export const SLIDER_REACH = 1.1

/** Speeds up (above 1) or slows down (below 1) the whole marker, at normal fight speed. */
export const SLIDER_SPEED = 0.85

/** Each strike, every wave's speed is nudged up or down by up to this share (0.25 = 25%), at random, so no two strikes wander the same. */
export const SLIDER_SPEED_JITTER = 0.18

// ---------------------------------------------------------------------------
// Calmer hands: Toughness and Strength
// ---------------------------------------------------------------------------

/**
 * Each point of the attacker's Toughness takes this much off the marker's
 * restlessness (0.03 = 3% less per point): it moves slower and its jitter
 * waves get smaller.
 */
export const CALM_PER_TOUGHNESS = 0.03

/** Each point of the attacker's Strength does the same (0.03 = 3% less per point). */
export const CALM_PER_STRENGTH = 0.03

/**
 * Toughness and Strength together never calm it by more than this
 * (0.45 = 45% less restless), so stopping in the green always takes timing.
 */
export const CALM_MAX = 0.45

// ---------------------------------------------------------------------------
// Harder weapons: strike difficulty
// ---------------------------------------------------------------------------

/**
 * How hard a weapon is to swing well. A weapon's line in src/config/weapons.ts
 * can name one of these with `strikeDifficulty`; a weapon that names none is 'normal'.
 * - greenScale / yellowScale: the green and yellow zones are this share of their usual
 *   width (GREEN_HALF_WIDTH and YELLOW_HALF_WIDTH above). The rules judge with these too.
 * - speedScale: the marker moves this many times faster.
 * - jitterScale: its quick jitter waves (the `calmable` ones) are this many times bigger,
 *   so it lurches about more randomly.
 * - momentum: true to move the marker by momentum (see HAMMER_MOMENTUM below) instead of the waves.
 * - label: what the item's description says about it ('' says nothing).
 * 'normal' is all 1s, so every other weapon plays exactly as before.
 */
export const STRIKE_DIFFICULTIES = {
  normal: { greenScale: 1, yellowScale: 1, speedScale: 1, jitterScale: 1, momentum: false, label: '' },
  // The great hammer (n: "its hard to hit with"). First guesses: the green is under half as wide
  // (0.4 x 0.2 = 0.08, a twenty-fifth of the bar), the yellow two-thirds as wide, the marker
  // 1.6 times as fast and its jitter 1.8 times as big. That's still clearly harder than a sword
  // even for a hero with the 10 Strength it needs (whose Strength calms the marker by 30%).
  // Its marker moves by momentum (n asked), so jitterScale has no waves to grow; it's kept for a weapon without momentum.
  brutal: { greenScale: 0.4, yellowScale: 0.65, speedScale: 1.6, jitterScale: 1.8, momentum: true, label: 'hard to hit with' },
} as const

/** The name of a strike difficulty: 'normal' or 'brutal'. */
export type StrikeDifficultyName = keyof typeof STRIKE_DIFFICULTIES

/** One strike difficulty's numbers. */
export type StrikeDifficulty = (typeof STRIKE_DIFFICULTIES)[StrikeDifficultyName]

// ---------------------------------------------------------------------------
// The great hammer's marker: momentum
// ---------------------------------------------------------------------------

/**
 * How the great hammer's marker moves (n: "make it move by applying acceleration so it doesn't
 * just switch left right instantly the faster its going left the longer it takes to go back
 * right but make the amount of acceleration and the direction still random").
 *
 * The marker has a speed. Every so often it gets a new push (an acceleration) of a random size
 * and a random direction, and the push changes its speed bit by bit, so a fast marker takes a
 * while to slow down and turn round. Places on the bar go from -1 to 1 (the bar is 2 wide).
 * - accelMin / accelMax: how hard a push is, in bar places per second per second.
 * - maxSpeed: the fastest it ever goes, in bar places per second.
 * - pushEveryMinMs / pushEveryMaxMs: a new push comes after a random time between these.
 * - edgeBounce: at an end of the bar it bounces back with this share of its speed (0.5 = half).
 * - stepMs: how finely the movement is worked out (smaller is smoother; 10 is plenty).
 * All of these are at normal fight speed, before the weapon's speedScale and the hero's calm.
 * First guesses, easy to tune.
 */
export const HAMMER_MOMENTUM = {
  accelMin: 3,
  accelMax: 9,
  maxSpeed: 2.2,
  pushEveryMinMs: 250,
  pushEveryMaxMs: 750,
  edgeBounce: 0.5,
  stepMs: 10,
} as const

// ---------------------------------------------------------------------------
// Steering the marker with the keys
// ---------------------------------------------------------------------------

/**
 * Steering the marker with A / D or the left / right arrows (n: "allow the wasd keys and arrow keys
 * to influence the acceleration of the aimer"; W, S, up and down do nothing on the bar). While a key
 * is held the marker speeds up that way, on top of its own wandering (the waves, or the great hammer's
 * momentum); let go and the push dies away, so it goes back to moving the way it did on its own (see
 * src/ui/battle/minigames/keyPush/keyPush.ts). It never leaves the bar: it stops at the ends.
 * Places are bar places (-1 to 1, so the bar is 2 wide).
 * - accel: how hard a held key pushes, in bar places a second, every second.
 * - drag: how quickly the push's speed dies away (per second). Top speed while holding is accel / drag (16 / 6 = about 2.7).
 * - fadeBack: once the key is let go, how quickly the marker slides back onto its own path (per second).
 * - maxOffset: the furthest the keys can push it from its own path.
 * - easeInSeconds / easeOutSeconds: how long a key's push takes to fade in when held and out when let go
 *   (shared with the crosshair: KEY_PUSH_EASE_IN_SECONDS / KEY_PUSH_EASE_OUT_SECONDS in src/config/aimerKeys.ts).
 * First guesses: holding a key moves it about 0.8 (nearly half the bar) in half a second, enough to fight
 * the wandering, and it glides on about 0.25 after you let go while the push fades, so stopping in the
 * green still takes timing.
 * The same numbers steer the great hammer's bar. The attacker's stats can scale `accel` later (see src/config/aimerKeys.ts).
 */
export const STRIKE_KEY_PUSH = { accel: 16, drag: 6, fadeBack: 2, maxOffset: 1.2, easeInSeconds: KEY_PUSH_EASE_IN_SECONDS, easeOutSeconds: KEY_PUSH_EASE_OUT_SECONDS } as const
