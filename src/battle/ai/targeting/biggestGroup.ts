/**
 * "Who stands in the biggest group?": a way of picking a target that looks
 * at where the heroes bunch up. The dragon uses it to pick who to claw
 * (see ../modes/breathPlan.ts), and the 'crowd_hunter' tag uses it to rank
 * targets (see targeting.ts).
 */
import type { Battle } from '../../battleState'
import type { Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { livingPlayers } from '../senses/sides'
import { stepCounter } from '../senses/steps'
import { compareNumbers, inOrder, type Ranking } from '../ranking'

/**
 * The hero standing in the biggest group: the most heroes (them included) in the
 * 3 x 3 square around them. On a tie, the one fewest steps away, then the first listed.
 */
export const biggestGroupTarget = (battle: Battle, unit: BattleUnit): BattleUnit | undefined => {
  const stepsFromUnit = stepCounter(battle, unit.tile)
  const nearerFirst: Ranking<BattleUnit> = (a, b) => compareNumbers(stepsFromUnit(a.tile), stepsFromUnit(b.tile))
  return [...livingPlayers(battle)].sort(inOrder([biggerGroupFirst(battle), nearerFirst]))[0]
}

/**
 * Ranks heroes by the group they stand in, biggest first: how many heroes (them included)
 * stand in the 3 x 3 square around them. Also used by the 'crowd_hunter' tag (see targeting.ts).
 */
export const biggerGroupFirst = (battle: Battle): Ranking<BattleUnit> => {
  const heroes = livingPlayers(battle)
  return (a, b) => compareNumbers(groupSize(heroes, b.tile), groupSize(heroes, a.tile))
}

/** How many of the heroes stand in the 3 x 3 square centred on this tile. */
const groupSize = (heroes: BattleUnit[], center: Tile): number => {
  return heroes.filter((hero) => Math.abs(hero.tile.x - center.x) <= 1 && Math.abs(hero.tile.y - center.y) <= 1).length
}
