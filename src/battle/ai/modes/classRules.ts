/**
 * Class rules: two things some enemies do on top of their mode's plan,
 * because of what they are rather than what mood they're in.
 * - A healer (a priest) heals a badly hurt ally first, if it can (see ../healing/healing.ts).
 * - A unit that can't move and shoot in one turn (a rifleman) gets its plan
 *   trimmed to one or the other.
 * decideTurn.ts applies them around the mode's planner.
 */
import { findUnit, type Battle } from '../../battleState'
import { sameTile } from '../../grid'
import type { BattleUnit } from '../../units'
import type { AiMode } from '../brain'
import { planHeal } from '../healing/healing'
import { canShootSomeoneFrom } from '../senses/reach'
import { chooseTarget } from '../targeting/targeting'
import { holdFire, walkThenHit, type AiPlan } from './plan'

/** A heal for this turn, as a plan, or null when there's nobody to heal. A sleeping sentry doesn't heal. */
export const healFirst = (battle: Battle, unit: BattleUnit, mode: AiMode, moveRange: number): AiPlan | null => {
  const heal = mode === 'waiting' ? null : planHeal(battle, unit, moveRange)
  return heal ? { mode, ...heal } : null
}

/** The plan as it is, or trimmed to "move or shoot" for a unit that can't do both in one turn. */
export const withMoveOrShootRule = (battle: Battle, unit: BattleUnit, plan: AiPlan): AiPlan => {
  return unit.cantMoveAndShoot ? moveOrShoot(battle, unit, plan) : plan
}

/**
 * For an enemy that can't move and shoot: if it can already hit someone
 * from where it stands, it stays and shoots (its favorite target if that one
 * is in reach). Otherwise it walks as planned and holds its fire.
 * (A fleeing one always runs, even with a shot lined up.)
 */
const moveOrShoot = (battle: Battle, unit: BattleUnit, plan: AiPlan): AiPlan => {
  if (plan.mode !== 'fleeing' && canShootSomeoneFrom(battle, unit, unit.tile)) {
    return walkThenHit(battle, unit, plan.mode, unit.tile, plannedTargetOrNew(battle, unit, plan))
  }
  return sameTile(plan.moveTo, unit.tile) ? plan : holdFire(plan)
}

/** The target the plan named, or (if it named nobody) whoever the enemy would go after now. */
const plannedTargetOrNew = (battle: Battle, unit: BattleUnit, plan: AiPlan): BattleUnit | undefined => {
  const planned = plan.targetId ? findUnit(battle, plan.targetId) : undefined
  return planned ?? chooseTarget(battle, unit)
}
