/**
 * Steering the aimers with the keys: the numbers shared by the aiming game's crosshair and the
 * strike game's marker. Each aimer's own push is in its own config (AIM_KEY_PUSH in aimingGame.ts,
 * STRIKE_KEY_PUSH in strikeGame.ts); this scales how hard the keys push for a given fighter
 * (see keyPushMultiplier in src/ui/battle/minigames/keyPush/keyPushMultiplier.ts), and says how
 * smoothly a key's push fades in and out (at the bottom).
 *
 * n: "config for now but add a place later to add multipliers based on wis/agi". So today every
 * fighter steers the same (1), and the per-stat numbers are 0. To let Wisdom or Agility steer
 * harder, raise them: 0.05 would be 5% more push for each point.
 */

/** Every fighter's key push is multiplied by this (1 = as set in AIM_KEY_PUSH / STRIKE_KEY_PUSH). */
export const KEY_PUSH_MULTIPLIER = 1

/** Extra push for each point of Wisdom (0.05 = 5% more a point). 0 for now. */
export const KEY_PUSH_PER_WISDOM = 0

/** Extra push for each point of Agility (0.05 = 5% more a point). 0 for now. */
export const KEY_PUSH_PER_AGILITY = 0

/**
 * Smoother keys (n: "make the arrow key inputs a little smoother"): a key's push doesn't switch fully
 * on the moment it goes down and fully off the moment it comes up. It fades in over the first
 * KEY_PUSH_EASE_IN_SECONDS of holding, and fades out over KEY_PUSH_EASE_OUT_SECONDS after letting go
 * (see the "input" in src/ui/battle/minigames/keyPush/keyPush.ts). 0 would switch at once, like before.
 * Both are first guesses: raise them for a softer, floatier feel, lower them for a snappier one.
 * They steer both aimers (AIM_KEY_PUSH and STRIKE_KEY_PUSH take them in).
 */
export const KEY_PUSH_EASE_IN_SECONDS = 0.15

/** How long a let-go key's push takes to fade right out, in seconds (a guess, see above). */
export const KEY_PUSH_EASE_OUT_SECONDS = 0.2
