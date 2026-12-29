/**
 * How hard the keys push an aimer for one fighter (see keyPush.ts), as a multiplier on the
 * push's acceleration: 1 = as set in the config.
 *
 * n: "config for now but add a place later to add multipliers based on wis/agi". This is that
 * place. Today KEY_PUSH_PER_WISDOM and KEY_PUSH_PER_AGILITY are 0, so it's always
 * KEY_PUSH_MULTIPLIER (1). Raise them in src/config/aimerKeys.ts to make Wisdom or Agility steer harder.
 */
import type { BattleUnit } from '../../../../battle/units'
import { KEY_PUSH_MULTIPLIER, KEY_PUSH_PER_AGILITY, KEY_PUSH_PER_WISDOM } from '../../../../config/aimerKeys'

/** The multiplier for this fighter. (A unit's resistance is its Wisdom, see battle/units.ts.) Never below 0. */
export const keyPushMultiplier = (unit: BattleUnit): number => {
  const fromStats = 1 + unit.resistance * KEY_PUSH_PER_WISDOM + unit.agility * KEY_PUSH_PER_AGILITY
  return Math.max(0, KEY_PUSH_MULTIPLIER * fromStats)
}
