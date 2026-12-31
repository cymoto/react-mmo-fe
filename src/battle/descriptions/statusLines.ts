/**
 * The popup's lines for the lasting effects on a unit (Barrier, Haste,
 * poison, slow, Determination, the Fae talents' Fairydust, Sparkleshield and Fae trick, and Penelope's Bodyguard): what each does and how many turns it has
 * left. unitInfo.ts adds them under the unit's battle numbers.
 */
import { BARRIER_BLOCK } from '../../config/miracles'
import { HASTE_MOVE } from '../../config/miracles'
import { SLOW_MOVE_CUT } from '../../config/combat'
import { hasBarrier } from '../statusEffects/barrier'
import { determinationTurnsOf, hasDetermination } from '../statusEffects/determination'
import { isHasted } from '../statusEffects/haste'
import { isPoisoned, poisonDamage, poisonTurnsLeft } from '../statusEffects/poison'
import { isSlowed, slowTurnsLeft } from '../statusEffects/slow'
import type { BattleUnit } from '../units'
import type { InfoLine } from './unitInfo'
import { faeStatusLines } from '../../uniqueHeroes/combat/talents/talentText'
import { guardStatusLines } from '../../uniqueHeroes/combat/guardText'

/** One line for each effect on the unit right now, saying what it does and how many turns it has left. */
export const statusEffectLines = (unit: BattleUnit): InfoLine[] => {
  const lines: InfoLine[] = []
  if (hasBarrier(unit)) lines.push({ label: 'Barrier', value: `-${BARRIER_BLOCK} damage per hit, ${turnsLeft(unit.barrierTurns)} left` })
  if (isHasted(unit)) lines.push({ label: 'Haste', value: `+${HASTE_MOVE} move, ${turnsLeft(unit.hasteTurns)} left` })
  if (isPoisoned(unit)) lines.push({ label: 'Poisoned', value: `-${poisonDamage(unit)} HP each turn, ${turnsLeft(poisonTurnsLeft(unit))} left` })
  if (isSlowed(unit)) lines.push({ label: 'Slowed', value: `-${SLOW_MOVE_CUT} move, ${turnsLeft(slowTurnsLeft(unit))} left` })
  if (hasDetermination(unit)) lines.push({ label: 'Determination', value: `steadier strike and aim, ${turnsLeft(determinationTurnsOf(unit))} left` })
  // Vairess's Fae talents: Fairydust on an enemy, her Sparkleshield and Fae trick (see uniqueHeroes/combat/talents/).
  lines.push(...faeStatusLines(unit))
  // Penelope's Bodyguard: a chain mark on her and on the ally she guards (see uniqueHeroes/combat/guardText.ts).
  lines.push(...guardStatusLines(unit))
  return lines
}

/** "1 turn" or "3 turns". */
const turnsLeft = (turns: number): string => {
  return turns === 1 ? '1 turn' : `${turns} turns`
}
