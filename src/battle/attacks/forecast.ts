/**
 * The forecast: what the attack screen shows before you hit an enemy.
 *
 * It tells the player the chance the enemy dodges and the lowest and
 * highest damage the hit can roll (the attacker's Wisdom narrows the gap;
 * see combat.ts), after any Barrier on the target (see barrier.ts).
 */
import { blockDamage } from '../statusEffects/barrier'
import { attackDamage, damageRange, dodgeChance } from './combat'
import type { SpellId } from '../magic/spells'
import { spellAmount } from '../magic/spellEffects'
import type { BattleMap } from '../grid'
import type { BattleUnit } from '../units'

export interface HitForecast {
  /** 0 to 100: the chance the target dodges. Only physical attacks can be dodged. */
  dodgePercent: number
  minDamage: number
  maxDamage: number
}

/** What hitting the target with a normal attack ('attack') or a spell would do. */
export const hitForecast = (attacker: BattleUnit, move: 'attack' | SpellId, target: BattleUnit, map?: BattleMap): HitForecast => {
  const base = move === 'attack' ? attackDamage(attacker, target) : spellAmount(attacker, move, target)
  const { min, max } = damageRange(base, attacker)
  const dodgePercent = canBeDodged(attacker, move) ? toPercent(dodgeChance(attacker, target, map)) : 0
  return { dodgePercent, minDamage: blockDamage(target, min), maxDamage: blockDamage(target, max) }
}

/** Only a normal physical attack (weapons) can be dodged. Magic and spells always land. */
const canBeDodged = (attacker: BattleUnit, move: 'attack' | SpellId): boolean => {
  return move === 'attack' && attacker.attackKind === 'physical'
}

/** A chance from 0 to 1 as a whole percent: 0.255 becomes 26. */
const toPercent = (chance: number): number => {
  return Math.round(chance * 100)
}
