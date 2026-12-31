/**
 * Fae talents (Vairess, n 2026-12-31): her own menu in place of spells and miracles. They cost
 * nothing (no MP or crystals), only a cooldown; they're instant (no casting game). Turns count on
 * her own turns, with the turn she uses one as turn 1. Each turn she either attacks or uses one
 * talent, never both, and only one talent (n). She can still walk after a talent. Cooldowns reset
 * every battle. The rules are in src/uniqueHeroes/combat/talents/.
 */

/** Every Fae talent's id. */
export type FaeTalentId = 'fairydust' | 'sparkleshield' | 'blink' | 'faeTrick'

/** One Fae talent's numbers. */
export interface FaeTalent {
  name: string
  /** Her turns before she can use it again, counting the turn she uses it (n). */
  cooldownTurns: number
  /** How many of her turns it lasts (0 for an instant one like Blink) (n). */
  durationTurns: number
}

export const FAE_TALENTS: Record<FaeTalentId, FaeTalent> = {
  // n: enemies 50% more likely to miss, 3 turns, 6 turn cooldown. A 3x3 area within 4 tiles; an extra
  // 50% miss roll before their usual dodge, on spells too; no damage.
  fairydust: { name: 'Fairydust', cooldownTurns: 6, durationTurns: 3 },
  // n: all damage halved, 2 turns, 6 turn cooldown. Herself only; after Barrier; at least 1 damage.
  sparkleshield: { name: 'Sparkleshield', cooldownTurns: 6, durationTurns: 2 },
  // n: teleport up to 15 squares away, 8 turn cooldown. Any free tile, through walls and units, not a lake.
  blink: { name: 'Blink', cooldownTurns: 8, durationTurns: 0 },
  // n: lasts 10 turns, 15 turn cooldown; the first lethal hit (poison too) becomes a dodge, then it ends.
  faeTrick: { name: 'Fae trick', cooldownTurns: 15, durationTurns: 10 },
}

/** Fairydust: the side of its square area, in tiles (n: 3x3). */
export const FAIRYDUST_AREA = 3
/** Fairydust: how far away she can center it, in tiles (n: 4). */
export const FAIRYDUST_RANGE = 4
/** Fairydust: the extra chance a dusted enemy's attack misses, before its usual dodge roll (n: 50%). */
export const FAIRYDUST_MISS_CHANCE = 0.5
/** Sparkleshield: the share of damage she still takes (n: halved). */
export const SPARKLESHIELD_DAMAGE_TIMES = 0.5
/** Blink: the most steps away she can land (n: 15). */
export const BLINK_RANGE = 15
