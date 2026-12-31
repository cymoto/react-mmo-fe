/**
 * Vairess hits back (n: "she counter attacks in melee", and she can't parry).
 *
 * A hero with a lance and shield hits back only after parrying every arrow of the parry game (see
 * src/battle/attacks/counterAttack.ts and answerParry in endTurn.ts). Vairess can't parry, so her
 * counter doesn't wait for that: when an enemy's melee hit on her lands (or she dodges it) and she's
 * still standing, she punches it back at once. The usual counter attack rules decide the rest
 * (side by side, both standing, a counter never brings another counter).
 *
 * Only for a unit with fists: an ordinary hero who can't parry still never hits back.
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { findUnit, type Battle } from '../../battle/battleState'
import { counterAttack } from '../../battle/attacks/counterAttack'
import { hasFists } from './uniqueHeroUnit'

/** After `attackerId` (an enemy) hit `defenderId`: a defender with fists hits back, if the counter rules allow. Otherwise the battle as it was. */
export const fistsHitBack = (battle: Battle, attackerId: string, defenderId: string, dice: SeededDice): Battle => {
  const defender = findUnit(battle, defenderId)
  if (!defender || !hasFists(defender)) return battle
  return counterAttack(battle, attackerId, defenderId, dice)
}
