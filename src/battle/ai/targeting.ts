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
 */
import type { Battle } from '../battleState'
import type { BattleUnit } from '../units'
import { livingPlayers, stepCounter } from './battleView'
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

/** The adventurer this enemy goes after, or undefined if none are left. */
export function chooseTarget(battle: Battle, unit: BattleUnit): BattleUnit | undefined {
  const pathSteps = pathStepsTo(battle, unit)
  const rankings = [...tagRankings(unit), nearestByPath(pathSteps), nearestByWalls(battle, unit), leastHpFirst]
  return [...candidates(battle, pathSteps)].sort(inOrder(rankings))[0]
}

/** The adventurers worth considering: the ones it has a path to, or everyone if it can reach nobody. */
function candidates(battle: Battle, pathSteps: Map<string, number>): BattleUnit[] {
  const players = livingPlayers(battle)
  const reachable = players.filter((player) => pathSteps.get(player.id)! < Infinity)
  return reachable.length > 0 ? reachable : players
}

/** For each adventurer (by id), the steps this unit needs to walk before it can hit them. Infinity = no path. */
function pathStepsTo(battle: Battle, unit: BattleUnit): Map<string, number> {
  return new Map(livingPlayers(battle).map((player) => [player.id, stepsToHit(battle, unit, player)(unit.tile)]))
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
