/**
 * One planner per AI mode: a function that turns the battle into this
 * turn's plan (where to walk and who to hit) for an enemy in that mode.
 *
 * Each planner does two things: pick the tile to walk to (movement.ts and
 * shooting.ts know how), then hit someone from there (walkThenHit in plan.ts).
 * decideTurn.ts picks the mode and calls the matching planner.
 */
import type { Battle } from '../battleState'
import type { BattleUnit } from '../units'
import { livingPlayers, protectedAllies, stepCounter, stepsToNearestPlayer } from './battleView'
import type { AiMode } from './brain'
import { chokepointToHold } from './chokepoints'
import { tileToAttack, tileToFlee, tileToGuard, tileToHold, tileToKite } from './movement'
import { stayPut, walkThenHit, type AiPlan } from './plan'
import { tileToShoot } from './shooting'
import { chooseTarget } from './targeting'

/** Turns the battle into a plan. `moveRange` is how far the enemy may walk this turn. */
export type Planner = (battle: Battle, unit: BattleUnit, moveRange: number) => AiPlan

/** The planner for each mode. */
export const PLANNERS: Record<AiMode, Planner> = {
  waiting: planWait,
  attacking: planAttack,
  kiting: planKite,
  fleeing: planFlee,
  resting: planRest,
  guarding: planGuard,
  holding: planHold,
  shooting: planShoot,
  charging: planCharge,
}

/** A sentry that hasn't woken up stands still and does nothing. */
function planWait(_battle: Battle, unit: BattleUnit): AiPlan {
  return stayPut(unit, 'waiting')
}

/** Charges its target (see targeting.ts) and hits it if it gets there. */
function planAttack(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const target = chooseTarget(battle, unit)!
  return walkThenHit(battle, unit, 'attacking', tileToAttack(battle, unit, target, moveRange), target)
}

/**
 * A charger (Dr Warmachine) rolls straight at the nearest adventurer, right up
 * next to them, even though its gun reaches much further. It picks its target
 * and its tile as if it had a melee weapon (see asCloseFighter), then hits
 * with its real reach from wherever it stopped.
 */
function planCharge(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const closeIn = asCloseFighter(unit)
  const target = chooseTarget(battle, closeIn)!
  return walkThenHit(battle, unit, 'charging', tileToAttack(battle, closeIn, target, moveRange), target)
}

/** The same unit with a reach of 1, so "the tile it can hit from" means "the tile next to the target". */
function asCloseFighter(unit: BattleUnit): BattleUnit {
  return { ...unit, attackRange: 1, minAttackRange: 1, arcs: false }
}

/**
 * A ranged enemy shoots from where it stands if it can, or walks only as far
 * as it needs to for a shot, ideally behind a guardian (see shooting.ts).
 */
function planShoot(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const target = chooseTarget(battle, unit)!
  return walkThenHit(battle, unit, 'shooting', tileToShoot(battle, unit, target, moveRange), target)
}

/** A skirmisher with an adventurer right next to it backs off to a tile it can still shoot from. */
function planKite(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const target = chooseTarget(battle, unit)!
  return walkThenHit(battle, unit, 'kiting', tileToKite(battle, unit, target, moveRange), target)
}

/** Runs away. If it's still cornered next to someone, it hits back. */
function planFlee(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  return walkThenHit(battle, unit, 'fleeing', tileToFlee(battle, unit, moveRange), undefined)
}

/** A badly hurt chaos siren far from the heroes stands still and hits nobody, so she heals (see restHeal.ts). */
function planRest(_battle: Battle, unit: BattleUnit): AiPlan {
  return stayPut(unit, 'resting')
}

/**
 * A guardian holds a chokepoint: it walks into the narrow gap and stays
 * there, hitting whoever comes into reach, but never steps out to chase.
 */
function planHold(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const gap = chokepointToHold(battle, unit)!
  return walkThenHit(battle, unit, 'holding', tileToHold(battle, unit, gap, moveRange), undefined)
}

/**
 * Protects the vulnerable ally in the most danger (the one an adventurer is
 * closest to), by standing in the way of that adventurer and hitting them.
 */
function planGuard(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const ally = allyInMostDanger(battle, unit)
  const threat = nearestPlayerTo(battle, ally)
  return walkThenHit(battle, unit, 'guarding', tileToGuard(battle, unit, ally, threat, moveRange), threat)
}

/** Of the allies this guardian protects, the one with an adventurer fewest steps away. */
function allyInMostDanger(battle: Battle, guardian: BattleUnit): BattleUnit {
  return closestTo(protectedAllies(battle, guardian), (ally) => stepsToNearestPlayer(battle, ally.tile))
}

/** The living adventurer fewest steps (around walls) from this unit. */
function nearestPlayerTo(battle: Battle, unit: BattleUnit): BattleUnit {
  const stepsFromUnit = stepCounter(battle, unit.tile)
  return closestTo(livingPlayers(battle), (player) => stepsFromUnit(player.tile))
}

/** The unit with the lowest `steps` (the first one on a tie). */
function closestTo(units: BattleUnit[], steps: (unit: BattleUnit) => number): BattleUnit {
  return units.reduce((best, unit) => (steps(unit) < steps(best) ? unit : best))
}
