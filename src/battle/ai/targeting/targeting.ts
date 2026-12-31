/**
 * Picking which adventurer an enemy goes after this turn (its "favorite
 * target"). Who it hits once it has walked is in whoToHit.ts, and who a
 * guardian protects and blocks is in guardTargets.ts.
 *
 * First, only adventurers the enemy has a path to count (see pathfinding.ts):
 * if walls or other adventurers cut one off, it picks someone else. Only if
 * nobody can be reached does it fall back to everyone.
 *
 * Each targeting tag brings a way to rank adventurers ("lowest HP first",
 * "strongest caster first", "easiest to kill first", "in the biggest group first"). The enemy's tags are used in the order they're
 * listed, so the first targeting tag matters most. Ties then go to the
 * nearest adventurer (by the real path), then the nearest around the walls
 * alone, then the one with less HP. An enemy with no targeting tag just goes
 * for the nearest one (that's the "brute" way).
 *
 * Two things that aren't people can be targets too (see structures.ts):
 * - a convoy's carts: every enemy that has a path to one goes for it before
 *   anyone else (destroying them all wins them the ambush),
 * - a village's gate doors: only when the enemy can reach no adventurer at
 *   all, it goes for a door it can reach, to break its way in.
 *
 * An adventurer Penelope guards counts as her for the rankings by HP, toughness and magic (a hit on them
 * is a hit on her, see uniqueHeroes/combat/guardLinks.ts), so an assassin won't pick a hurt ally she guards.
 */
import { HUNTER_DEFENSE_WEIGHT } from '../../../config/ai'
import type { Battle } from '../../battleState'
import type { BattleUnit } from '../../units'
import { isCart } from '../../board/structures'
import { livingCartsAndPlayers, livingDoors } from '../senses/sides'
import { stepCounter } from '../senses/steps'
import { stepsToHitFromHere } from '../senses/pathfinding'
import { brainOf } from '../brain'
import { compareNumbers, inOrder, type Ranking } from '../ranking'
import type { AiTag } from '../tags'
import { biggerGroupFirst } from './biggestGroup'
import { hitTakerOf } from '../../../uniqueHeroes/combat/guardLinks'

/** A way to sort possible targets: negative means `a` is the better target, positive means `b` is. */
type TargetRanking = Ranking<BattleUnit>

/**
 * For each possible target (by unit id), how many steps this enemy must walk
 * before it can hit it. Infinity means there's no path at all.
 */
type PathSteps = Map<string, number>

/** Ranks adventurers by HP left, least first. */
const leastHpFirst: TargetRanking = (a, b) => a.hp - b.hp

/** Ranks adventurers by how easy they are to kill (their hunt score), easiest first. */
const easiestKillFirst: TargetRanking = (a, b) => compareNumbers(huntScore(a), huntScore(b))

/** Ranks adventurers by how dangerous their magic is, strongest first. */
const strongestCasterFirst: TargetRanking = (a, b) => magicPower(b) - magicPower(a)

/**
 * How hard an adventurer is to kill, for a hunter: lower is easier.
 * It's the HP they have left (never below 0) plus HUNTER_DEFENSE_WEIGHT for
 * each point of defense (Toughness plus armor), so low HP and low Toughness both count.
 */
export const huntScore = (unit: BattleUnit): number => {
  return Math.max(0, unit.hp) + HUNTER_DEFENSE_WEIGHT * unit.defense
}

/** How dangerous an adventurer's spells and miracles are. */
const magicPower = (unit: BattleUnit): number => {
  return unit.spellPower + unit.miraclePower
}

/**
 * The tags that change who an enemy goes after, and how each ranks adventurers.
 * Each is a function of the battle, because some rankings (the biggest group) look at where everyone stands.
 */
const TARGET_RANKINGS: Partial<Record<AiTag, (battle: Battle) => TargetRanking>> = {
  assassin: (battle) => byWhoTakesTheHit(battle, leastHpFirst),
  mage_hunter: (battle) => byWhoTakesTheHit(battle, strongestCasterFirst),
  hunter: (battle) => byWhoTakesTheHit(battle, easiestKillFirst),
  crowd_hunter: biggerGroupFirst,
}

/** The ranking used on who would really take each hit: a guarded ally is ranked as Penelope, who'd take it. */
const byWhoTakesTheHit = (battle: Battle, ranking: TargetRanking): TargetRanking => {
  return (a, b) => ranking(hitTakerOf(battle, a), hitTakerOf(battle, b))
}

/** Ranks the convoy's cart ahead of anyone else. (Number(true) is 1, Number(false) is 0.) */
const cartFirst: TargetRanking = (a, b) => Number(isCart(b)) - Number(isCart(a))

/** The adventurer (or cart, or door) this enemy goes after, or undefined if none are left. */
export const chooseTarget = (battle: Battle, unit: BattleUnit): BattleUnit | undefined => {
  const pathSteps = pathStepsTo(battle, unit)
  const bestTargetFirst = inOrder(targetRankings(battle, unit, pathSteps))
  return [...candidates(battle, pathSteps)].sort(bestTargetFirst)[0]
}

/**
 * Every ranking this enemy uses, most important first: the cart, then its
 * own targeting tags, then the nearest by path, then the nearest around the
 * walls alone, then the one with the least HP.
 */
const targetRankings = (battle: Battle, unit: BattleUnit, pathSteps: PathSteps): TargetRanking[] => {
  return [cartFirst, ...tagRankings(battle, unit), nearestByPath(pathSteps), nearestByWalls(battle, unit), byWhoTakesTheHit(battle, leastHpFirst)]
}

/**
 * What's worth considering, in this order:
 * 1. the adventurers and the cart it has a path to,
 * 2. if none, the doors it has a path to (to break in),
 * 3. if none, every adventurer and the cart (it edges toward them around the walls).
 */
const candidates = (battle: Battle, pathSteps: PathSteps): BattleUnit[] => {
  const reachable = (targets: BattleUnit[]) => targets.filter((target) => hasPath(pathSteps, target))
  const cartAndPeople = livingCartsAndPlayers(battle)
  const choicesInOrder = [reachable(cartAndPeople), reachable(livingDoors(battle)), cartAndPeople]
  return choicesInOrder.find((list) => list.length > 0) ?? []
}

/** True if the enemy has some path to a tile it can hit this target from. */
const hasPath = (pathSteps: PathSteps, target: BattleUnit): boolean => {
  return pathSteps.get(target.id)! < Infinity
}

/** For each possible target (the cart, the adventurers and the doors), the steps this unit needs to walk before it can hit it. */
const pathStepsTo = (battle: Battle, unit: BattleUnit): PathSteps => {
  const targets = [...livingCartsAndPlayers(battle), ...livingDoors(battle)]
  return new Map(targets.map((target) => [target.id, stepsToHitFromHere(battle, unit, target)]))
}

/** Nearest first, by the real path (around walls and units) to a tile it can hit them from. */
const nearestByPath = (pathSteps: PathSteps): TargetRanking => {
  return (a, b) => compareNumbers(pathSteps.get(a.id)!, pathSteps.get(b.id)!)
}

/** Nearest first, by steps around walls only, ignoring units: a tie-breaker for when nobody can be reached. */
const nearestByWalls = (battle: Battle, unit: BattleUnit): TargetRanking => {
  const wallSteps = stepCounter(battle, unit.tile)
  return (a, b) => compareNumbers(wallSteps(a.tile), wallSteps(b.tile))
}

/** The rankings from this unit's targeting tags, in the order the tags are listed. Tags that don't change targeting are skipped. */
const tagRankings = (battle: Battle, unit: BattleUnit): TargetRanking[] => {
  return brainOf(unit).tags.flatMap((tag) => {
    const ranking = TARGET_RANKINGS[tag]
    return ranking ? [ranking(battle)] : []
  })
}
