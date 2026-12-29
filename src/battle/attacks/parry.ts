/**
 * Parrying: an adventurer with a lance and shield can block an enemy's hit.
 *
 * When an enemy hits them in melee (from the next tile; shots and magic
 * can't be parried), the enemy turn pauses and the arrow game pops up above the
 * adventurer: a short row of arrows to press in order, one at a time, each
 * before its short window closes.
 * Press them all right and the hit is blocked. Miss one, or run out of
 * time, and the hit lands as usual. Then the rest of the enemies take their turn.
 *
 * The arrows are rolled with the battle's seeded dice and saved in the
 * battle, so a reload shows the same arrows. The clock runs on the screen
 * (rules never read the time), which sends the keys pressed so far when an
 * arrow's time is up (too few keys, so the hit lands).
 */
import type { SeededDice } from '../../core/random'
import { distance } from '../grid'
import type { BattleUnit } from '../units'
import { PARRY_ARROW_COUNT } from '../../config/combat'

// This number lives in the config files (src/config/), so it's easy to change.
export { PARRY_ARROW_COUNT }

export const PARRY_ARROWS = ['up', 'down', 'left', 'right'] as const

export type ParryArrow = (typeof PARRY_ARROWS)[number]

/** A paused enemy turn, waiting for the player to answer the arrow game. Plain data, so it saves. */
export interface PendingParry {
  attackerId: string
  targetId: string
  /** The arrows to press, in order. */
  arrows: ParryArrow[]
  /** The enemies that still act this turn after this one, in order. */
  enemiesLeft: string[]
  /** The first enemy turn's "slow" and "shield" notes (see enemyPhase.ts), carried over the pause. */
  slow: boolean
  shielded: boolean
}

/** True if this attack brings up the arrow game: a physical melee hit on a living unit that can parry. */
export const triggersParry = (attacker: BattleUnit, target: BattleUnit): boolean => {
  return attacker.attackKind === 'physical' && isMeleeHit(attacker, target) && target.canParry && target.hp > 0
}

/**
 * True for a melee hit: the attacker strikes from the very next tile. Shots, thrown
 * rocks and anything else from further away can't be parried (n: only melee attacks).
 */
export const isMeleeHit = (attacker: BattleUnit, target: BattleUnit): boolean => {
  return distance(attacker.tile, target.tile) === 1
}

/** A fresh row of arrows to press. */
export const rollParryArrows = (dice: SeededDice): ParryArrow[] => {
  return Array.from({ length: PARRY_ARROW_COUNT }, () => dice.pickFrom(PARRY_ARROWS))
}

/** True if the keys pressed are exactly the arrows, in order. */
export const parryMatches = (arrows: readonly ParryArrow[], keys: readonly string[]): boolean => {
  return keys.length === arrows.length && arrows.every((arrow, index) => keys[index] === arrow)
}
