/**
 * Aiming game config: the little game an adventurer plays to fire a ranged
 * attack (a bow, crossbow, musket, throwing knives or mortar: any weapon
 * whose attack reaches further than 1 step).
 * Change a number here and the whole game picks it up.
 *
 * A card pops up with the shooter on the left and the target on the right.
 * A crosshair drifts around over the target in a smooth, wandering path, and
 * the player presses Space (or clicks / taps) once to fire:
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

/** Fired within this far of the target's middle (in target sizes) counts as a hit. 0.35 is a bit inside the picture's edge. */
export const HIT_RADIUS = 0.35

/** Fired within this far of the middle is a bullseye: a hit that does a little more damage. */
export const BULLSEYE_RADIUS = 0.08

/** A bullseye's damage is multiplied by this (1.2 = a fifth more). Set it to 1 for no bonus. */
export const BULLSEYE_POWER = 1.2

/** How long the player has to fire, at normal fight speed (the fight speed setting stretches it). Not fired by then, it's a miss. */
export const AIM_TIME_MS = 5000

/** How far the crosshair can drift from the target's middle, up, down, left or right (in target sizes). */
export const CROSSHAIR_REACH = 0.8

/**
 * How the crosshair drifts: on each axis it follows a few waves added
 * together (a big slow one, a middling one and a small quick sway), so its
 * path wanders smoothly and doesn't repeat for a long while.
 * `share` is how much of CROSSHAIR_REACH each wave covers (they must add up to 1),
 * and `perSecond` is how many times a second it swings back and forth, at normal speed.
 * With these numbers (and HIT_RADIUS 0.35) the crosshair is over the target about a
 * third of the time, and always comes over it well before AIM_TIME_MS runs out.
 */
export const CROSSHAIR_WAVES = [
  { share: 0.5, perSecond: 0.5 },
  { share: 0.3, perSecond: 1.1 },
  { share: 0.2, perSecond: 1.9 },
] as const

/** Speeds up (above 1) or slows down (below 1) the whole crosshair drift, at normal fight speed. */
export const CROSSHAIR_SPEED = 1

/**
 * Each shot, every wave's speed is nudged up or down by up to this share (0.2 = 20%), at random,
 * so the up-and-down and the side-to-side don't stay in step and each shot drifts differently.
 */
export const CROSSHAIR_SPEED_JITTER = 0.2

/** How long the card shows "Hit!", "Bullseye!" or "Missed!" before the shot goes to the rules, at normal fight speed. */
export const AIM_RESULT_MS = 700

/**
 * Steadier hands: a shooter's stat calms the crosshair a little. Wisdom steadies
 * guns (musket, mortar) and Agility steadies bows (hunting bow, hand crossbow).
 * Each point of the stat takes STEADY_PER_POINT off how far the crosshair drifts
 * (0.02 = 2% less per point), but never more than STEADY_MAX in all (0.25 = a
 * quarter less), so aiming always stays a challenge. Set STEADY_PER_POINT to 0
 * to switch it off.
 */
export const STEADY_PER_POINT = 0.02
export const STEADY_MAX = 0.25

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
 * Nimble targets: an enemy's Agility makes it move about while it's aimed at.
 * Each point of Agility makes it sway TARGET_SWAY_PER_AGILITY target sizes from its
 * spot (0.03 = 3% of its width), up to TARGET_SWAY_MAX, swinging back and forth
 * TARGET_SWAY_PER_SECOND times a second at normal fight speed. The shot is judged
 * from where the target was when fired, so a swaying target is harder to hit.
 */
export const TARGET_SWAY_PER_AGILITY = 0.03
export const TARGET_SWAY_MAX = 0.3
export const TARGET_SWAY_PER_SECOND = 0.7
