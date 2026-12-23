/**
 * Picking which adventurer an enemy goes after.
 *
 * First, only adventurers the enemy has a path to count (see pathfinding.ts):
 * if walls or other adventurers cut one off, it picks someone else. Only if
 * nobody can be reached does it fall back to everyone.
 *
 * Each targeting tag brings a way to rank adventurers ("lowest HP first",
 * "strongest caster first"). The enemy's tags are used in the order they're
 * listed, so the first targeting tag matters most. Ties then go to the
 * nearest adventurer (by the real path), then the nearest around the walls
 * alone, then the one with less HP. An enemy with no targeting tag just goes
 * for the nearest one (that's the "brute" way).
 *
 * Two things that aren't people can be targets too (see structures.ts):
 * - a convoy's cart: every enemy that has a path to it goes for it before
 *   anyone else (destroying it wins them the ambush),
 * - a village's gate doors: only when the enemy can reach no adventurer at
 *   all, it goes for a door it can reach, to break its way in.
 */
import type { Battle } from '../battleState'
import type { BattleUnit } from '../units'
import { isCart } from '../structures'
import { livingCarts, livingDoors, livingPlayers, stepCounter } from './battleView'
import { brainOf } from './brain'
import { stepsToHit } from './pathfinding'
import { compareNumbers, inOrder, type Ranking } from './ranking'
import type { AiTag } from './tags'

/** A way to sort adventurers: negative means `a` is the better target, positive means `b` is. */
type TargetRanking = Ranking<BattleUnit>

/** Ranks adventurers by HP left, least first. */
const leastHpFirst: TargetRanking = (a, b) => a.hp - b.hp

/** The tags that change who an enemy goes after, and how each ranks adventurers. */
const TARGET_RANKINGS: Partial<Record<AiTag, TargetRanking>> = {
  assassin: leastHpFirst,
  mage_hunter: (a, b) => magicPower(b) - magicPower(a),
}

/** Ranks the convoy's cart ahead of anyone else. */
const cartFirst: TargetRanking = (a, b) => Number(isCart(b)) - Number(isCart(a))

/** The adventurer (or cart, or door) this enemy goes after, or undefined if none are left. */
export function chooseTarget(battle: Battle, unit: BattleUnit): BattleUnit | undefined {
  const pathSteps = pathStepsTo(battle, unit)
  const rankings = [cartFirst, ...tagRankings(unit), nearestByPath(pathSteps), nearestByWalls(battle, unit), leastHpFirst]
  return [...candidates(battle, pathSteps)].sort(inOrder(rankings))[0]
}

/**
 * What's worth considering, in this order:
 * 1. the adventurers and the cart it has a path to,
 * 2. if none, the doors it has a path to (to break in),
 * 3. if none, every adventurer and the cart (it edges toward them around the walls).
 */
function candidates(battle: Battle, pathSteps: Map<string, number>): BattleUnit[] {
  const reachable = (units: BattleUnit[]) => units.filter((target) => pathSteps.get(target.id)! < Infinity)
  const people = [...livingCarts(battle), ...livingPlayers(battle)]
  const choices = [reachable(people), reachable(livingDoors(battle)), people]
  return choices.find((list) => list.length > 0) ?? []
}

/** For each possible target (by id), the steps this unit needs to walk before it can hit it. Infinity = no path. */
function pathStepsTo(battle: Battle, unit: BattleUnit): Map<string, number> {
  const targets = [...livingCarts(battle), ...livingPlayers(battle), ...livingDoors(battle)]
  return new Map(targets.map((target) => [target.id, stepsToHit(battle, unit, target)(unit.tile)]))
}

/** Nearest first, by the real path (around walls and units) to a tile it can hit them from. */
function nearestByPath(pathSteps: Map<string, number>): TargetRanking {
  return (a, b) => compareNumbers(pathSteps.get(a.id)!, pathSteps.get(b.id)!)
}

/** Nearest first, by steps around walls only, ignoring units: a tie-breaker for when nobody can be reached. */
function nearestByWalls(battle: Battle, unit: BattleUnit): TargetRanking {
  const wallSteps = stepCounter(battle, unit.tile)
  return (a, b) => compareNumbers(wallSteps(a.tile), wallSteps(b.tile))
}

/** The rankings from this unit's targeting tags, in the order the tags are listed. */
function tagRankings(unit: BattleUnit): TargetRanking[] {
  return brainOf(unit)
    .tags.map((tag) => TARGET_RANKINGS[tag])
    .filter((ranking): ranking is TargetRanking => ranking !== undefined)
}

/** How dangerous an adventurer's spells and miracles are. */
function magicPower(unit: BattleUnit): number {
  return unit.spellPower + unit.miraclePower
}
