/**
 * Where a ranged enemy (an archer, a rifleman, a mage) stands to shoot.
 *
 * The idea, in order:
 * 1. If it can already shoot someone from where it stands, it doesn't move.
 *    Walking costs nothing here, but a rifleman can't move and shoot in the
 *    same turn, and nobody should give up a good spot for no reason.
 * 2. Otherwise it looks at every tile it can walk to this turn from where it
 *    could shoot someone, and ranks them (most important first):
 *    a. not right next to an adventurer (never walk into a sword),
 *    b. a shot at its favorite target, if it has one (see targeting.ts),
 *    c. out of the adventurers' melee reach next turn, where possible,
 *    d. behind a guardian (the guardian stands between it and the adventurers),
 *    e. the fewest steps walked (move only as far as needed).
 * 3. If no tile this turn gives a shot, it walks toward its target like
 *    everyone else, to get a shot next turn.
 *
 * Ranking by "a, then b, then c..." is done with a list of numbers per tile,
 * compared one by one (like sorting words letter by letter). Lower is better.
 */
import { BEHIND_GUARDIAN_MAX_STEPS } from '../../config/ai'
import { moveTargets, type Battle } from '../battleState'
import { distance, neighbors, tileKey, type Tile } from '../grid'
import type { BattleUnit } from '../units'
import { livingAllies, livingPlayers, stepCounter } from './battleView'
import { hasTag } from './brain'
import { canHitFrom, endOf, tileToAttack, walkablePaths, type Path } from './movement'

/** The tile this ranged unit should end its walk on this turn. */
export function tileToShoot(battle: Battle, unit: BattleUnit, target: BattleUnit, moveRange: number): Tile {
  if (canShootSomeoneFrom(battle, unit, unit.tile)) return unit.tile
  const shots = walkablePaths(battle, unit, moveRange).filter((path) => canShootSomeoneFrom(battle, unit, endOf(path)))
  if (shots.length === 0) return tileToAttack(battle, unit, target, moveRange)
  return endOf(lowestScore(shots, shootingScore(battle, unit, target)))
}

/** True if the unit, standing on `tile`, could shoot at least one adventurer. */
export function canShootSomeoneFrom(battle: Battle, unit: BattleUnit, tile: Tile): boolean {
  return livingPlayers(battle).some((player) => canHitFrom(battle.map, tile, unit, player))
}

/**
 * Every tile an adventurer could walk next to on their next turn: their
 * reachable tiles and the tiles beside those. A unit standing there could be
 * hit by a sword next turn.
 */
export function meleeReach(battle: Battle): Set<string> {
  const reach = new Set<string>()
  for (const hero of livingPlayers(battle)) {
    for (const path of moveTargets(battle, hero, hero.moveRange).values()) {
      const end = endOf(path)
      reach.add(tileKey(end))
      for (const next of neighbors(battle.map, end)) reach.add(tileKey(next))
    }
  }
  return reach
}

/**
 * A test for "is this tile behind one of my guardians?": some guardian on
 * the unit's side stands within BEHIND_GUARDIAN_MAX_STEPS of the tile, on a
 * shortest walk from the nearest adventurer to it. So an adventurer coming
 * for the shooter has to get past the guardian first.
 */
export function behindGuardianTest(battle: Battle, unit: BattleUnit): (tile: Tile) => boolean {
  const guardians = livingAllies(battle, unit).filter((ally) => hasTag(ally, 'guardian'))
  if (guardians.length === 0) return () => false
  const fromHeroes = livingPlayers(battle).map((hero) => stepCounter(battle, hero.tile))
  const fromGuardians = guardians.map((guardian) => ({ tile: guardian.tile, steps: stepCounter(battle, guardian.tile) }))

  return (tile) => {
    const fromHero = nearestCounter(fromHeroes, tile)
    if (!fromHero || fromHero(tile) === Infinity) return false
    return fromGuardians.some((guardian) => {
      const stepsToTile = guardian.steps(tile)
      const isClose = stepsToTile > 0 && stepsToTile <= BEHIND_GUARDIAN_MAX_STEPS
      return isClose && fromHero(guardian.tile) + stepsToTile === fromHero(tile)
    })
  }
}

/** The step counter (one per adventurer) that gives the fewest steps to `tile`. */
function nearestCounter(counters: ((to: Tile) => number)[], tile: Tile): ((to: Tile) => number) | undefined {
  return counters.reduce<((to: Tile) => number) | undefined>((best, counter) => (!best || counter(tile) < best(tile) ? counter : best), undefined)
}

/** The ranking from the top of this file, as a function from a walk to its list of numbers. */
function shootingScore(battle: Battle, unit: BattleUnit, target: BattleUnit): (path: Path) => number[] {
  const reach = meleeReach(battle)
  const isBehindGuardian = behindGuardianTest(battle, unit)
  const heroes = livingPlayers(battle)
  const flag = (yes: boolean) => (yes ? 1 : 0)

  return (path) => {
    const tile = endOf(path)
    return [
      flag(heroes.some((hero) => distance(hero.tile, tile) === 1)),
      flag(!canHitFrom(battle.map, tile, unit, target)),
      flag(reach.has(tileKey(tile))),
      flag(!isBehindGuardian(tile)),
      path.length - 1,
    ]
  }
}

/** The walk with the lowest score, comparing the numbers in order. The first one found wins a tie. */
function lowestScore(paths: Path[], score: (path: Path) => number[]): Path {
  const scored = paths.map((path) => ({ path, score: score(path) }))
  return scored.reduce((best, each) => (compareScores(each.score, best.score) < 0 ? each : best)).path
}

/** Compares two lists of numbers: the first number that differs decides. */
function compareScores(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}
