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
 * nearest adventurer (by the real path), then the one with less HP. An enemy with no targeting
 * tag just goes for the nearest one (that's the "brute" way).
 */
import type { Battle } from '../battle/battleState'
import type { BattleUnit } from '../battle/units'
import { compareNumbers, livingPlayers, stepCounter } from './battleView'
import { brainOf } from './brain'
import { stepsToHit } from './pathfinding'
import type { AiTag } from './tags'

/**
 * A way to sort adventurers, like Java's Comparator: a negative number means
 * `a` comes first, a positive number means `b` comes first, 0 means a tie.
 */
type Ranking = (a: BattleUnit, b: BattleUnit) => number

/** The tags that change who an enemy goes after, and how each ranks adventurers. */
const TARGET_RANKINGS: Partial<Record<AiTag, Ranking>> = {
  assassin: (a, b) => a.hp - b.hp,
  mage_hunter: (a, b) => magicPower(b) - magicPower(a),
}

/** The adventurer this enemy goes after, or undefined if none are left. */
export function chooseTarget(battle: Battle, unit: BattleUnit): BattleUnit | undefined {
  const pathSteps = pathStepsTo(battle, unit)
  const players = livingPlayers(battle)
  const reachable = players.filter((player) => pathSteps.get(player.id)! < Infinity)
  const candidates = reachable.length > 0 ? reachable : players

  // Steps around walls only, ignoring units: a tie-breaker for when nobody can be reached.
  const wallSteps = stepCounter(battle, unit.tile)
  const nearestByPath: Ranking = (a, b) => compareNumbers(pathSteps.get(a.id)!, pathSteps.get(b.id)!)
  const nearestByWalls: Ranking = (a, b) => compareNumbers(wallSteps(a.tile), wallSteps(b.tile))
  const leastHpFirst: Ranking = (a, b) => a.hp - b.hp
  const rankings = [...tagRankings(unit), nearestByPath, nearestByWalls, leastHpFirst]
  return [...candidates].sort(inOrder(rankings))[0]
}

/** For each adventurer (by id), the steps this unit needs to walk before it can hit them. Infinity = no path. */
function pathStepsTo(battle: Battle, unit: BattleUnit): Map<string, number> {
  return new Map(livingPlayers(battle).map((player) => [player.id, stepsToHit(battle, unit, player)(unit.tile)]))
}

/** The rankings from this unit's targeting tags, in the order the tags are listed. */
function tagRankings(unit: BattleUnit): Ranking[] {
  return brainOf(unit)
    .tags.map((tag) => TARGET_RANKINGS[tag])
    .filter((ranking): ranking is Ranking => ranking !== undefined)
}

/** Combines rankings: use the first one, and only if it's a tie, the next one, and so on. */
function inOrder(rankings: Ranking[]): Ranking {
  return (a, b) => {
    for (const ranking of rankings) {
      const result = ranking(a, b)
      if (result !== 0) return result
    }
    return 0
  }
}

/** How dangerous an adventurer's spells and miracles are. */
function magicPower(unit: BattleUnit): number {
  return unit.spellPower + unit.miraclePower
}
