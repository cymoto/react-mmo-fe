/**
 * The enemy AI's decision for one turn: which mode it's in, where it walks,
 * and who it hits. This is the one function the battle rules call.
 *
 * It's pure: it only reads the battle and gives back a plan, so the same
 * battle always gives the same plan. That keeps it easy to test, and lets a
 * multiplayer server run it later and get the same answer as the browser.
 *
 * The steps, in order:
 * 1. With no adventurers left, stay put.
 * 2. Pick this turn's mode (the state machine, see modes/stateMachine.ts).
 * 3. A healer heals a badly hurt ally if it can (see modes/classRules.ts).
 *    A dragon goes after the biggest group with its flame breath or claws (see modes/breathPlan.ts).
 * 4. Otherwise the mode's planner says where to walk and who to hit (see modes/modePlanners.ts).
 * 5. A unit that can't move and shoot in one turn (a rifleman) gets its
 *    plan trimmed to one or the other (see modes/classRules.ts).
 */
import { findUnit, type Battle } from '../battleState'
import type { BattleUnit } from '../units'
import { brainOf, type AiMode } from './brain'
import { breathPlan } from './modes/breathPlan'
import { healFirst, withMoveOrShootRule } from './modes/classRules'
import { PLANNERS } from './modes/modePlanners'
import { stayPut, type AiPlan } from './modes/plan'
import { nextMode } from './modes/stateMachine'
import { livingPlayers } from './senses/sides'

// The plan type lives in modes/plan.ts; other files import it from here.
export type { AiPlan }

/**
 * What this enemy does this turn. `moveRange` is how far it may walk; it's
 * usually its own move range, but a "slow" start takes 1 off.
 */
export const decideTurn = (battle: Battle, unitId: string, moveRange?: number): AiPlan => {
  const unit = findUnit(battle, unitId)!
  if (livingPlayers(battle).length === 0) return stayPut(unit, brainOf(unit).mode)
  const mode = nextMode(battle, unit)
  const range = moveRange ?? unit.moveRange
  return healFirst(battle, unit, mode, range) ?? breathPlan(battle, unit, mode, range) ?? modePlan(battle, unit, mode, range)
}

/** The mode planner's plan, with the move-or-shoot rule on top. */
const modePlan = (battle: Battle, unit: BattleUnit, mode: AiMode, moveRange: number): AiPlan => {
  return withMoveOrShootRule(battle, unit, PLANNERS[mode](battle, unit, moveRange))
}
