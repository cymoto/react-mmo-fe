/**
 * A coward catching its breath: an enemy with the "coward" AI tag that spent
 * its turn running away (its mode is "fleeing", see ai/stateMachine.ts), and
 * ends that turn with no adventurer or troop close by, gets back a little HP.
 * So a coward the heroes let get away comes back a bit healthier.
 *
 * The two numbers (how close counts as "close by", and how much it heals)
 * live in src/config/ai.ts. No dice are rolled here.
 */
import { COWARD_REST_HEAL, COWARD_REST_SAFE_STEPS } from '../config/ai'
import { addLog, findUnit, livingFighters, replaceUnit, type Battle } from './battleState'
import { distance } from './grid'
import { withHealing } from './hitPoints'
import type { BattleUnit } from './units'

/** How much HP a resting coward with `maxHp` gets back: 10% (see config), rounded, but at least 1. */
export function restHealAmount(maxHp: number): number {
  return Math.max(1, Math.round(maxHp * COWARD_REST_HEAL))
}

/**
 * The end of the unit's turn: if it can rest (see canRest), it heals and the
 * log says so. Otherwise the battle comes back unchanged.
 */
export function catchBreath(battle: Battle, unitId: string): Battle {
  const unit = findUnit(battle, unitId)
  if (!unit || !canRest(battle, unit)) return battle
  const rested = withHealing(unit, restHealAmount(unit.maxHp))
  return addLog(replaceUnit(battle, rested), `${unit.name} catches its breath (+${rested.hp - unit.hp} HP).`)
}

/** True for a hurt, still-standing unit that ran away this turn and has nobody from the party close by. */
function canRest(battle: Battle, unit: BattleUnit): boolean {
  const isHurt = unit.hp > 0 && unit.hp < unit.maxHp
  return isHurt && isFleeing(unit) && !partyIsClose(battle, unit)
}

/** True if the unit's AI ran away this turn. */
function isFleeing(unit: BattleUnit): boolean {
  return unit.ai?.mode === 'fleeing'
}

/** True if any standing adventurer or troop (not a cart or door) is within the "close by" steps. */
function partyIsClose(battle: Battle, unit: BattleUnit): boolean {
  return livingFighters(battle).some((fighter) => distance(fighter.tile, unit.tile) <= COWARD_REST_SAFE_STEPS)
}
