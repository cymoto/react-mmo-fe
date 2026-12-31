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
import { addLog, afterHurt, findUnit, livingUnits, replaceUnit, type Battle } from '../battleState'
import { shareOfMostHp, withDamageTaken } from '../hitPoints'
import type { BattleUnit, Side } from '../units'
import { lineForHit, sparkleDamage } from '../../uniqueHeroes/combat/talents/faeStatuses'
import { hitTakerOf, takesTheHitLine } from '../../uniqueHeroes/combat/guardLinks'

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

/**
 * One unit loses its poison damage, the poison wears down a turn, and the log says so (and if it fell).
 * When Penelope guards the unit, she takes that damage instead (see uniqueHeroes/combat/guardLinks.ts).
 */
const hurtByPoison = (battle: Battle, stale: BattleUnit): Battle => {
  // Read fresh: an earlier tick this turn may have changed it (she may have taken an ally's poison).
  const unit = findUnit(battle, stale.id)!
  const taker = hitTakerOf(battle, unit)
  if (taker.id !== unit.id) return guardTakesPoison(battle, unit, taker)
  const bite = poisonBite(unit, poisonDamage(unit))
  const hurt = withDamageTaken(wornDown(unit), bite.damage)
  const logged = addLog(replaceUnit(battle, hurt), bite.line)
  return afterHurt(wearsOffLine(logged, hurt), hurt)
}

/** The guarded unit's poison bites its guard instead (the poisoned unit's amount, less her Sparkleshield), and wears down on the unit. */
const guardTakesPoison = (battle: Battle, unit: BattleUnit, guard: BattleUnit): Battle => {
  const bite = poisonBite(guard, poisonDamage(unit))
  const worn = wornDown(unit)
  const hurt = withDamageTaken(guard, bite.damage)
  const logged = addLog(replaceUnit(replaceUnit(battle, worn), hurt), takesTheHitLine(guard, unit), bite.line)
  return afterHurt(wearsOffLine(logged, worn), hurt)
}

/**
 * What the poison does to whoever takes it: `amount` (the poisoned unit's share of HP), never more HP than
 * they have left, and the log line. Vairess's Sparkleshield halves it, and her Fae trick dodges it if it
 * would kill her (see uniqueHeroes/combat/talents/faeStatuses.ts).
 */
const poisonBite = (taker: BattleUnit, amount: number): { damage: number; line: string } => {
  const damage = Math.min(sparkleDamage(taker, amount), taker.hp)
  return { damage, line: lineForHit(taker, damage, `${taker.name} takes ${damage} poison damage.`) }
}

/** The unit with its poison one turn closer to wearing off. */
const wornDown = (unit: BattleUnit): BattleUnit => {
  return { ...unit, poisonTurns: poisonTurnsLeft(unit) - 1 }
}

/** "The poison wears off Bran." once a standing unit's poison is used up. */
const wearsOffLine = (battle: Battle, unit: BattleUnit): Battle => {
  return unit.hp > 0 && !isPoisoned(unit) ? addLog(battle, `The poison wears off ${unit.name}.`) : battle
}
