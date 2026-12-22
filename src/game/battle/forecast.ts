/**
 * The forecast: what the attack screen shows before you hit an enemy.
 *
 * It tells the player the chance the enemy dodges and how much damage the
 * hit would do. Damage has no random spread yet, so the low and high ends
 * are the same number; keeping both lets a spread be added later without
 * changing the screen.
 */
import { attackDamage, dodgeChance } from './combat'
import { spellAmount, type SpellId } from './spells'
import type { BattleUnit } from './units'

export interface HitForecast {
  /** 0 to 100: the chance the target dodges. Only physical attacks can be dodged. */
  dodgePercent: number
  minDamage: number
  maxDamage: number
}

/** What hitting the target with a normal attack ('attack') or a spell would do. */
export function hitForecast(attacker: BattleUnit, move: 'attack' | SpellId, target: BattleUnit): HitForecast {
  const damage = move === 'attack' ? attackDamage(attacker, target) : spellAmount(attacker, move, target)
  return { dodgePercent: canBeDodged(attacker, move) ? toPercent(dodgeChance(target)) : 0, minDamage: damage, maxDamage: damage }
}

/** Only a normal physical attack (weapons) can be dodged. Magic and spells always land. */
function canBeDodged(attacker: BattleUnit, move: 'attack' | SpellId): boolean {
  return move === 'attack' && attacker.attackKind === 'physical'
}

function toPercent(chance: number): number {
  return Math.round(chance * 100)
}
