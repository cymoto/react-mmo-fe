/**
 * Resting in place: a unit with `restHeals` (the chaos siren) that spends a whole turn
 * without walking or attacking gets back a quarter of its most HP at the end of it.
 * Her AI chooses to do that once she has run far enough from the heroes (the 'resting'
 * mode, see ai/modes/stateMachine.ts).
 *
 * This is a different rule from a coward catching its breath (see cowardRest.ts: 10% after
 * running away). The enemy turn gives a unit at most one of the two each turn (see enemyPhase.ts).
 * The numbers live in src/config/restHeal.ts. No dice are rolled here.
 */
import { REST_HEAL_SHARE } from '../../config/restHeal'
import { addLog, findUnit, replaceUnit, type Battle } from '../battleState'
import { isHurtButStanding, shareOfMostHp, withHealing } from '../hitPoints'
import type { BattleUnit } from '../units'

/** What the unit did this turn: walked anywhere, and attacked (or cast) anyone. */
export interface TurnDeeds {
  walked: boolean
  attacked: boolean
}

/** How much HP a resting unit with `maxHp` gets back: 25% (see config), rounded, but at least 1. */
export const restHealAmount = (maxHp: number): number => {
  return shareOfMostHp(maxHp, REST_HEAL_SHARE)
}

/** True if the unit gets its rest heal at the end of a turn on which it did `deeds`. */
export const canRestInPlace = (unit: BattleUnit, deeds: TurnDeeds): boolean => {
  const stayedStill = !deeds.walked && !deeds.attacked
  return unit.restHeals === true && isHurtButStanding(unit) && stayedStill
}

/** The end of the unit's turn: if it rested (see canRestInPlace), it heals and the log says so. Otherwise the battle comes back unchanged. */
export const restInPlace = (battle: Battle, unitId: string, deeds: TurnDeeds): Battle => {
  const unit = findUnit(battle, unitId)
  if (!unit || !canRestInPlace(unit, deeds)) return battle
  const rested = withHealing(unit, restHealAmount(unit.maxHp))
  return addLog(replaceUnit(battle, rested), `${unit.name} rests (+${rested.hp - unit.hp} HP).`)
}
