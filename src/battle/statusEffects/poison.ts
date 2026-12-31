/**
 * Poison: what a giant spider's bite leaves behind.
 *
 * A bite that lands poisons the target for POISON_TURNS turns. At the start
 * of each of the poisoned unit's side's turns (your turn for heroes, the
 * enemy turn for enemies), it loses POISON_HP_SHARE of its most HP, then the
 * poison is one turn closer to wearing off. It can make a unit fall.
 *
 * Poison doesn't stack: a new bite while poisoned only starts the turns over.
 * The numbers are in src/config/combat.ts.
 *
 * A unit keeps the turns left in `poisonTurns`. Battles saved before poison
 * don't have it, which counts as 0 (not poisoned).
 */
import { POISON_HP_SHARE, POISON_TURNS } from '../../config/combat'
import { addLog, afterHurt, livingUnits, replaceUnit, type Battle } from '../battleState'
import { shareOfMostHp, withDamageTaken } from '../hitPoints'
import type { BattleUnit, Side } from '../units'
import { lineForHit, sparkleDamage } from '../../uniqueHeroes/combat/talents/faeStatuses'

/** How many more turns the unit's poison lasts (0 when it isn't poisoned, or the field is missing). */
export const poisonTurnsLeft = (unit: BattleUnit): number => {
  return unit.poisonTurns ?? 0
}

/** True while the unit is poisoned. */
export const isPoisoned = (unit: BattleUnit): boolean => {
  return poisonTurnsLeft(unit) > 0
}

/** The unit freshly poisoned: always POISON_TURNS turns, however much poison was left (it doesn't stack). */
export const poisoned = (unit: BattleUnit): BattleUnit => {
  return { ...unit, poisonTurns: POISON_TURNS }
}

/** How much HP the poison takes each turn: a share of the unit's most HP, rounded, never less than 1. */
export const poisonDamage = (unit: BattleUnit): number => {
  return shareOfMostHp(unit.maxHp, POISON_HP_SHARE)
}

/** The start of a side's turn: every poisoned unit standing on that side takes its poison damage. */
export const poisonTick = (battle: Battle, side: Side): Battle => {
  let result = battle
  for (const unit of livingUnits(battle, side).filter(isPoisoned)) {
    if (result.result !== 'fighting') break
    result = hurtByPoison(result, unit)
  }
  return result
}

/** One unit loses its poison damage, the poison wears down a turn, and the log says so (and if it fell). */
const hurtByPoison = (battle: Battle, unit: BattleUnit): Battle => {
  // Vairess's Sparkleshield halves it, and her Fae trick dodges it if it would kill her (see uniqueHeroes/combat/talents/faeStatuses.ts).
  const damage = Math.min(sparkleDamage(unit, poisonDamage(unit)), unit.hp)
  const hurt = { ...withDamageTaken(unit, damage), poisonTurns: poisonTurnsLeft(unit) - 1 }
  const logged = addLog(replaceUnit(battle, hurt), lineForHit(unit, damage, `${unit.name} takes ${damage} poison damage.`))
  const woreOff = hurt.hp > 0 && !isPoisoned(hurt) ? addLog(logged, `The poison wears off ${unit.name}.`) : logged
  return afterHurt(woreOff, hurt)
}
