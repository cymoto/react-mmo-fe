/**
 * Aiming game config: the little game an adventurer plays to fire a ranged
 * attack (a bow, crossbow, musket, throwing knives or mortar: any weapon
 * whose attack reaches further than 1 step).
 * Change a number here and the whole game picks it up.
 *
 * A card pops up with the shooter on the left and the target on the right.
 * The target moves about (more, faster and jerkier with its Agility) and a
 * crosshair follows the mouse (n: "let users aim with mouse") with a little smooth,
 * wandering drift on top (calmer with the shooter's Wisdom or Agility). Before the mouse
 * moves it drifts about the target's middle. WASD or the arrow keys push it about on
 * top of all that (AIM_KEY_PUSH, at the bottom), and a click, Space or Enter (or a
 * tap) fires once:
 * - crosshair over the target: a hit (the usual dodge roll still happens),
 * - right in the middle (a bullseye): a hit that does a little more damage,
 * - off the target, or no shot before the time runs out: a miss. No damage,
 *   but the shot was fired, so the ammo and the adventurer's turn are used.
 *
 * Distances are measured in "target sizes": 1 is the width of the target's
 * picture on the card, so 0.5 from the middle is the edge of the picture.
 * The screen measures how far from the target's middle the crosshair was when
 * fired, and the rules (battle/aimAttempt.ts) judge it with these numbers.
 *
 * Every number here is a first guess, easy to change.
 */
import { KEY_PUSH_EASE_IN_SECONDS, KEY_PUSH_EASE_OUT_SECONDS } from './aimerKeys'

/** Fired within this far of the target's middle (in target sizes) counts as a hit. 0.31 is well inside the picture's edge (it was 0.35 until n asked for aiming a little harder). */
export const HIT_RADIUS = 0.31

/** Fired within this far of the middle is a bullseye: a hit that does a little more damage. */
export const BULLSEYE_RADIUS = 0.08

/** A bullseye's damage is multiplied by this (1.2 = a fifth more). Set it to 1 for no bonus. */
export const BULLSEYE_POWER = 1.2

/** How long the player has to fire, at normal fight speed (the fight speed setting stretches it). Not fired by then, it's a miss. (5000 until n asked for more time to line up shots.) */
export const AIM_TIME_MS = 7500

/**
 * How far the crosshair can drift on its own from where it's pointed (the mouse, or the target's
 * middle before the mouse has moved), up, down, left or right (in target sizes).
 * n: "greatly reduce the baseline aim randomness": it was 0.6, now about a third of that, so on its
 * own it stays inside the hit ring and the challenge is following the moving target. The shakes
 * below (a musket after walking, point blank) still widen it, and Wisdom / Agility still calm it.
 */
export const CROSSHAIR_REACH = 0.2

/**
 * How the crosshair drifts: on each axis it follows a few waves added
 * together (a big slow one, a middling one and a small quick sway), so its
 * path wanders smoothly and doesn't repeat for a long while.
 * `share` is how much of CROSSHAIR_REACH each wave covers (they must add up to 1),
 * and `perSecond` is how many times a second it swings back and forth, at normal speed.
 * With CROSSHAIR_REACH 0.2 the drift alone never takes it out of the hit ring around where it's pointed.
 */
export const CROSSHAIR_WAVES = [
  { share: 0.5, perSecond: 0.5 },
  { share: 0.3, perSecond: 1.1 },
  { share: 0.2, perSecond: 1.9 },
] as const

/** Speeds up (above 1) or slows down (below 1) the whole crosshair drift, at normal fight speed. */
export const CROSSHAIR_SPEED = 0.8

/**
 * Each shot, every wave's speed is nudged up or down by up to this share (0.2 = 20%), at random,
 * so the up-and-down and the side-to-side don't stay in step and each shot drifts differently.
 * (The shooter's Wisdom cuts this, see SMOOTH_* below.)
 */
export const CROSSHAIR_SPEED_JITTER = 0.12

/** How long the card shows "Hit!", "Bullseye!" or "Missed!" before the shot goes to the rules, at normal fight speed. */
export const AIM_RESULT_MS = 700

/**
 * A steadier shooter aims better. The shooter's steadying stat (Agility for bows and
 * crossbows, Wisdom for muskets, knives and mortars; see STEADY_STAT_BY_AMMO) does three
 * things to the crosshair:
 * - STEADY_*: it drifts less far. Each point takes STEADY_PER_POINT off how far it
 *   drifts (0.02 = 2% less per point), STEADY_MAX at most (0.25 = a quarter less).
 * - SMOOTH_*: it wanders less randomly. Each point takes SMOOTH_PER_WISDOM off the quick
 *   little waves (they go into the big slow one instead) and off the random speed
 *   nudge (CROSSHAIR_SPEED_JITTER), SMOOTH_MAX at most (0.5 = half).
 * - FOCUS_*: it keeps coming back to the target and lingers there. Every so often
 *   (FOCUS_PER_SECOND times a second) it drifts toward wherever the target is, stays a
 *   while, then wanders off again. Each point of Wisdom pulls it FOCUS_PER_WISDOM of the
 *   way there (0.04 = 4%), FOCUS_MAX at most (0.5 = halfway), so it never sits dead on.
 *   FOCUS_LINGER is how long it stays: higher = longer stays and quicker drifts in and
 *   out (2 = it stays about 40% of the time, wanders about 40% and drifts the rest).
 * Set the PER numbers to 0 to switch any of them off. The caps keep aiming a challenge.
 */
export const STEADY_PER_POINT = 0.02
export const STEADY_MAX = 0.25
/**
 * Which stat steadies the crosshair (all three: STEADY_*, SMOOTH_*, FOCUS_*), by what the weapon fires.
 * n: bows (and crossbows, which fire arrows too) use Agility; every other ranged weapon uses Wisdom.
 */
export const STEADY_STAT_BY_AMMO: Partial<Record<string, 'agility' | 'wisdom'>> = { arrows: 'agility' }
export const DEFAULT_STEADY_STAT: 'agility' | 'wisdom' = 'wisdom'

export const SMOOTH_PER_WISDOM = 0.05
export const SMOOTH_MAX = 0.5
export const FOCUS_PER_WISDOM = 0.04
export const FOCUS_MAX = 0.5
export const FOCUS_PER_SECOND = 0.35
export const FOCUS_LINGER = 2

/**
 * The second shot: if the first shot misses, the shooter gets one more try,
 * easier to hit but weaker. Its hit ring is HIT_RADIUS times SECOND_SHOT_HIT_SCALE
 * (1.6 = 60% wider), there's no bullseye, and a hit does SECOND_SHOT_POWER of the
 * damage (0.5 = half). Miss that too and it's a miss.
 */
export const SECOND_SHOT_HIT_SCALE = 1.6
export const SECOND_SHOT_POWER = 0.5

/**
 * Shakier or steadier hands. Each is a multiplier on how far the crosshair drifts
 * (1 = as usual, above 1 = shakier, below 1 = steadier), and they multiply together.
 * - BRACED_*: weapons that are aimed from a stance (the musket): standing still all
 *   turn steadies the aim, walking first and then shooting makes it a lot shakier.
 * - POINT_BLANK_SHAKE: a target right next to the shooter is harder to aim at.
 */
export const BRACED_STILL_SHAKE = 0.8
export const BRACED_MOVED_SHAKE = 1.6
export const POINT_BLANK_SHAKE = 1.4

/**
 * The moving target (n: "increase baseline enemy movement": its reach and its slow waves' speed
 * are 1.5 times what they were; old values in brackets): the target's picture wanders about on the card while it's aimed
 * at, and the shot is judged from where it is at the moment of firing. The more
 * Agility the target has, the further, faster and jerkier it moves (0 Agility only
 * breathes on the spot). The tree in front of a target in a forest stays put, so a
 * moving target can slip behind it.
 * - TARGET_WAVES: like CROSSHAIR_WAVES, a big slow wave and a middling one, for a calm target.
 * - TARGET_REACH_*: how far it can move from its spot (in target sizes), TARGET_REACH_BASE
 *   plus TARGET_REACH_PER_AGILITY a point, TARGET_REACH_MAX at most.
 * - TARGET_UP_DOWN: its up-and-down is this share of its side-to-side (0.4 = 40%).
 * - TARGET_SPEED_*: every wave goes 1 + TARGET_SPEED_PER_AGILITY a point times as fast
 *   (0.2 = 20% faster a point), TARGET_SPEED_MAX times at most.
 * - TARGET_DART_*: a quick darting wave (TARGET_DART_PER_SECOND swings a second) that takes
 *   TARGET_DART_PER_AGILITY a point of its path from the slow waves, TARGET_DART_MAX at most.
 * - TARGET_JITTER_*: each shot every wave's speed is nudged at random by up to this share,
 *   TARGET_JITTER_PER_AGILITY a point, TARGET_JITTER_MAX at most, so a nimble target is less predictable.
 */
export const TARGET_WAVES = [
  { share: 0.65, perSecond: 0.45 }, // (0.3)
  { share: 0.35, perSecond: 1.05 }, // (0.7)
] as const
export const TARGET_REACH_BASE = 0.03 // (0.02)
export const TARGET_REACH_PER_AGILITY = 0.21 // (0.14)
/** (0.85) Only up to 1.1, not 1.5 times, so a nimble target doesn't slide off the card. */
export const TARGET_REACH_MAX = 1.1
export const TARGET_UP_DOWN = 0.4
export const TARGET_SPEED_PER_AGILITY = 0.45
/**
 * (4) The top end is held about where it was, so the nimblest target still moves smoothly: the slow
 * waves top out at 3 x 1.5 = 4.5 times their old speed against 4 before, and the dart (which only
 * nimble targets have) keeps its old speed.
 */
export const TARGET_SPEED_MAX = 3
export const TARGET_DART_PER_SECOND = 1.8
export const TARGET_DART_PER_AGILITY = 0.09
export const TARGET_DART_MAX = 0.5
export const TARGET_JITTER_PER_AGILITY = 0.07
export const TARGET_JITTER_MAX = 0.4

/**
 * Steering the crosshair with the keys (n: "allow the wasd keys and arrow keys to influence the
 * acceleration of the aimer"). While W, A, S, D or an arrow key is held, the crosshair speeds up
 * that way, on top of its own drift; let go and the push dies away, so it goes back to drifting
 * the way it did on its own (see src/ui/battle/minigames/keyPush/keyPush.ts). Distances are in
 * target sizes, like everything above.
 * - accel: how hard a held key pushes, in target sizes a second, every second.
 * - drag: how quickly the push's speed dies away (per second; higher = a lower top speed and less glide).
 *   The top speed while holding is accel / drag (12 / 6 = 2 target sizes a second).
 * - fadeBack: once the key is let go, how quickly the crosshair slides back onto its own path
 *   (per second; 2 = about two thirds of the way back each half second).
 * - maxOffset: the furthest the keys can push it from its own path.
 * - easeInSeconds / easeOutSeconds: how long a key's push takes to fade in when held and out when let go
 *   (shared with the strike bar: KEY_PUSH_EASE_IN_SECONDS / KEY_PUSH_EASE_OUT_SECONDS in src/config/aimerKeys.ts).
 * First guesses: holding a key drags the crosshair about 0.6 target sizes in half a second (enough to
 * pull it onto the target against the drift), and it glides on about 0.15 to 0.2 after you let go while
 * the push fades, so landing it in the ring still takes timing. The shooter's stats can scale `accel` later
 * (see src/config/aimerKeys.ts).
 */
export const AIM_KEY_PUSH = { accel: 12, drag: 6, fadeBack: 2, maxOffset: 1.2, easeInSeconds: KEY_PUSH_EASE_IN_SECONDS, easeOutSeconds: KEY_PUSH_EASE_OUT_SECONDS } as const
