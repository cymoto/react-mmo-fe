/**
 * Steering the aimers with the keys: the one number shared by the aiming game's crosshair and the
 * strike game's marker. Each aimer's own push is in its own config (AIM_KEY_PUSH in aimingGame.ts,
 * STRIKE_KEY_PUSH in strikeGame.ts); this scales how hard the keys push for a given fighter
 * (see keyPushMultiplier in src/ui/battle/minigames/keyPush/keyPushMultiplier.ts).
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
