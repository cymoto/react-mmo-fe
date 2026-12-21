/**
 * Picking which adventurer an enemy goes after.
 *
 * Each targeting tag brings a way to rank adventurers ("lowest HP first",
 * "strongest caster first"). The enemy's tags are used in the order they're
 * listed, so the first targeting tag matters most. Ties then go to the
 * nearest adventurer, then the one with less HP. An enemy with no targeting
 * tag just goes for the nearest one (that's the "brute" way).
 */
import type { Battle } from '../battle/battleState'
import type { BattleUnit } from '../battle/units'
import { livingPlayers, stepCounter } from './battleView'
import { brainOf } from './brain'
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
  const stepsFromUnit = stepCounter(battle, unit.tile)
  const nearestFirst: Ranking = (a, b) => stepsFromUnit(a.tile) - stepsFromUnit(b.tile)
  const leastHpFirst: Ranking = (a, b) => a.hp - b.hp
  const rankings = [...tagRankings(unit), nearestFirst, leastHpFirst]
  return [...livingPlayers(battle)].sort(inOrder(rankings))[0]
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
