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
 * 4. Otherwise the mode's planner (below) says where to walk and who to hit.
 * 5. A unit that can't move and shoot in one turn (a rifleman) gets its
 *    plan trimmed to one or the other.
 */
import { findUnit, type Battle } from '../battleState'
import { sameTile, type Tile } from '../grid'
import type { SpellId } from '../spells'
import type { BattleUnit } from '../units'
import { livingPlayers, protectedAllies, stepCounter, stepsToNearestPlayer } from './battleView'
import { brainOf, type AiMode } from './brain'
import { chokepointToHold } from './chokepoints'
import { planHeal } from './healing'
import { tileToAttack, tileToFlee, tileToGuard, tileToHold, tileToKite } from './movement'
import { canHitFrom, canShootSomeoneFrom } from './reach'
import { tileToShoot } from './shooting'
import { nextMode } from './stateMachine'
import { chooseTarget } from './targeting'

export interface AiPlan {
  /** The mode the enemy acted in. The battle saves it on the enemy for next turn. */
  mode: AiMode
  /** Where it stops. Its own tile if it stays put. */
  moveTo: Tile
  /** Who it hits (or casts on) after walking, or null for nobody. */
  targetId: string | null
  /** The spell it casts on the target instead of hitting, like a priest's Heal. Left out for a normal hit. */
  spell?: SpellId
}

/** Each mode has its own planner: a function that turns the battle into a plan. */
type Planner = (battle: Battle, unit: BattleUnit, moveRange: number) => AiPlan

const PLANNERS: Record<AiMode, Planner> = {
  waiting: planWait,
  attacking: planAttack,
  kiting: planKite,
  fleeing: planFlee,
  guarding: planGuard,
  holding: planHold,
  shooting: planShoot,
}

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
  const heal = mode === 'waiting' ? null : planHeal(battle, unit, range) // a sleeping sentry doesn't heal
  if (heal) return { mode, ...heal }
  const plan = PLANNERS[mode](battle, unit, range)
  return unit.cantMoveAndShoot ? moveOrShoot(battle, unit, plan) : plan
}

/**
 * For an enemy that can't move and shoot: if it can already hit someone
 * from where it stands, it stays and shoots (its favorite target if that one
 * is in reach). Otherwise it walks as planned and holds its fire.
 * (A fleeing one always runs, even with a shot lined up.)
 */
function moveOrShoot(battle: Battle, unit: BattleUnit, plan: AiPlan): AiPlan {
  if (canShootSomeoneFrom(battle, unit, unit.tile) && plan.mode !== 'fleeing') {
    const planned = plan.targetId ? findUnit(battle, plan.targetId) : undefined
    return walkThenHit(battle, unit, plan.mode, unit.tile, planned ?? chooseTarget(battle, unit))
  }
  return sameTile(plan.moveTo, unit.tile) ? plan : holdFire(plan)
}

/** The same plan without the shot at the end. */
function holdFire(plan: AiPlan): AiPlan {
  return { ...plan, targetId: null }
}

// ---------------------------------------------------------------------------
// One planner per mode
// ---------------------------------------------------------------------------

function planWait(_battle: Battle, unit: BattleUnit): AiPlan {
  return stayPut(unit, 'waiting')
}

function planAttack(battle: Battle, unit: BattleUnit, moveRange: number): AiPlan {
  const target = chooseTarget(battle, unit)!
  return walkThenHit(battle, unit, 'attacking', tileToAttack(battle, unit, target, moveRange), target)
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

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/**
 * After walking to `tile`: hit the favorite target if it's in reach,
 * otherwise the weakest adventurer in reach, otherwise nobody.
 */
function walkThenHit(battle: Battle, unit: BattleUnit, mode: AiMode, tile: Tile, favorite: BattleUnit | undefined): AiPlan {
  const victim = favorite && canHitFrom(battle.map, tile, unit, favorite) ? favorite : weakestInReach(battle, unit, tile)
  return { mode, moveTo: tile, targetId: victim?.id ?? null }
}

/** The adventurer with the least HP that the unit could hit from `tile` (the first listed on a tie), if any. */
function weakestInReach(battle: Battle, unit: BattleUnit, tile: Tile): BattleUnit | undefined {
  const inReach = livingPlayers(battle).filter((player) => canHitFrom(battle.map, tile, unit, player))
  return inReach.sort((a, b) => a.hp - b.hp)[0]
}

function stayPut(unit: BattleUnit, mode: AiMode): AiPlan {
  return { mode, moveTo: unit.tile, targetId: null }
}

/** The unit with the lowest `steps` (the first one on a tie). */
function closestTo(units: BattleUnit[], steps: (unit: BattleUnit) => number): BattleUnit {
  return units.reduce((best, unit) => (steps(unit) < steps(best) ? unit : best))
}
