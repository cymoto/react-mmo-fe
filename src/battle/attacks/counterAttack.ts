/**
 * Counter attacks: some units hit straight back when they're hit in melee.
 *
 * - An enemy with a counter attack (enemies with light weapons, and every
 *   boss; see counterAttack in src/config/enemies.ts) hits back right after a
 *   hero's melee hit on it, if it's still standing.
 * - A hero (or garrison troop) with a counter-attack weapon (light weapons
 *   like a dagger or club, and the lance and shield; see `counters` in
 *   src/config/weapons.ts) hits back at an enemy's melee hit, but only after
 *   parrying every arrow of it (see answerParry in endTurn.ts).
 * - Vairess (fists, she can't parry) hits back at an enemy's melee hit right after it,
 *   with no arrow game (see src/uniqueHeroes/combat/fistCounter.ts).
 *
 * Melee only: the two must stand next to each other, and the one hitting back
 * must be able to hit the next tile. A counter attack never brings another
 * counter attack, and it's an ordinary hit (dodge roll, damage, fight scene).
 */
import type { SeededDice } from '../../core/random'
import { findUnit, type Battle } from '../battleState'
import { isMeleeHit } from './parry'
import { strike } from './strike'
import type { BattleUnit } from '../units'

/**
 * After `attackerId` hit `defenderId`: the defender hits back if it has a counter attack
 * and may use it now (see canCounter). Otherwise the battle comes back as it was.
 */
export const counterAttack = (battle: Battle, attackerId: string, defenderId: string, dice: SeededDice): Battle => {
  const attacker = findUnit(battle, attackerId)
  const defender = findUnit(battle, defenderId)
  if (!attacker || !defender || !canCounter(battle, defender, attacker)) return battle
  return strike(battle, defender.id, attacker.id, dice, { action: 'counters' })
}

/** True if the defender may hit back now: it has a counter attack, both still stand, they're side by side, and it can hit the next tile. */
export const canCounter = (battle: Battle, defender: BattleUnit, attacker: BattleUnit): boolean => {
  return (
    battle.result === 'fighting' &&
    defender.counterAttack === true &&
    defender.hp > 0 &&
    attacker.hp > 0 &&
    isMeleeHit(attacker, defender) &&
    defender.minAttackRange <= 1 &&
    defender.attackKind === 'physical'
  )
}
