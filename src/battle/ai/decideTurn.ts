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
 * 2. Pick this turn's mode (the state machine, see stateMachine.ts).
 * 3. A healer heals a badly hurt ally if it can (see healing.ts).
 *    A dragon goes after the biggest group with its flame breath or claws (see biggestGroup.ts).
 * 4. Otherwise the mode's planner says where to walk and who to hit (see modePlanners.ts).
 * 5. A unit that can't move and shoot in one turn (a rifleman) gets its
 *    plan trimmed to one or the other.
 */
import { findUnit, type Battle } from '../battleState'
import { sameTile } from '../grid'
import type { BattleUnit } from '../units'
import { livingPlayers } from './senses/battleView'
import { breathPlan } from './choices/biggestGroup'
import { brainOf, type AiMode } from './brain'
import { planHeal } from './choices/healing'
import { PLANNERS } from './modePlanners'
import { holdFire, stayPut, walkThenHit, type AiPlan } from './plan'
import { canShootSomeoneFrom } from './senses/reach'
import { nextMode } from './stateMachine'
import { chooseTarget } from './choices/targeting'

// The plan type lives in plan.ts; other files import it from here.
export type { AiPlan }

/**
 * What this enemy does this turn. `moveRange` is how far it may walk; it's
 * usually its own move range, but a "slow" start takes 1 off.
 *
 * Two class rules come on top of the mode's plan:
 * - an enemy that can heal (a priest) heals a badly hurt ally if it can,
 * - an enemy that can't move and shoot (a rifleman) either stays put and
 *   shoots, or walks without shooting.
 */
export function decideTurn(battle: Battle, unitId: string, moveRange?: number): AiPlan {
  const unit = findUnit(battle, unitId)!
  if (livingPlayers(battle).length === 0) return stayPut(unit, brainOf(unit).mode)
  const mode = nextMode(battle, unit)
  const range = moveRange ?? unit.moveRange
  return healPlan(battle, unit, mode, range) ?? breathPlan(battle, unit, mode, range) ?? modePlan(battle, unit, mode, range)
}

/** A heal for this turn, as a plan, or null when there's nobody to heal. A sleeping sentry doesn't heal. */
function healPlan(battle: Battle, unit: BattleUnit, mode: AiMode, moveRange: number): AiPlan | null {
  const heal = mode === 'waiting' ? null : planHeal(battle, unit, moveRange)
  return heal ? { mode, ...heal } : null
}

/** The mode planner's plan, trimmed for a unit that can't move and shoot in one turn. */
function modePlan(battle: Battle, unit: BattleUnit, mode: AiMode, moveRange: number): AiPlan {
  const plan = PLANNERS[mode](battle, unit, moveRange)
  return unit.cantMoveAndShoot ? moveOrShoot(battle, unit, plan) : plan
}

/**
 * For an enemy that can't move and shoot: if it can already hit someone
 * from where it stands, it stays and shoots (its favorite target if that one
 * is in reach). Otherwise it walks as planned and holds its fire.
 * (A fleeing one always runs, even with a shot lined up.)
 */
function moveOrShoot(battle: Battle, unit: BattleUnit, plan: AiPlan): AiPlan {
  if (plan.mode !== 'fleeing' && canShootSomeoneFrom(battle, unit, unit.tile)) {
    return walkThenHit(battle, unit, plan.mode, unit.tile, plannedTargetOrNew(battle, unit, plan))
  }
  return sameTile(plan.moveTo, unit.tile) ? plan : holdFire(plan)
}

/** The target the plan named, or (if it named nobody) whoever the enemy would go after now. */
function plannedTargetOrNew(battle: Battle, unit: BattleUnit, plan: AiPlan): BattleUnit | undefined {
  const planned = plan.targetId ? findUnit(battle, plan.targetId) : undefined
  return planned ?? chooseTarget(battle, unit)
}
