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
 *    b. a shot at its favorite target, if it has one (see ../targeting/targeting.ts),
 *    c. out of the adventurers' melee reach next turn, where possible,
 *    d. behind a guardian (the guardian stands between it and the adventurers),
 *    e. the fewest steps walked (move only as far as needed).
 * 3. If no tile this turn gives a shot, it walks toward its target like
 *    everyone else, to get a shot next turn.
 *
 * Ranking by "a, then b, then c..." is done with a list of numbers per tile,
 * compared one by one (like sorting words letter by letter). Lower is better.
 * The two "is it safe?" questions (c and d) are answered in shooterSafety.ts.
 */
import type { Battle } from '../../battleState'
import { distance, tileKey, type Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { livingPlayers } from '../senses/sides'
import { canHitFrom, canShootSomeoneFrom } from '../senses/reach'
import { tileToAttack } from '../movement/movement'
import { endOf, walkablePaths, type Path } from '../movement/walkOptions'
import { compareScoreLists } from '../ranking'
import { behindGuardianTest, meleeReach } from './shooterSafety'

/** The tile this ranged unit should end its walk on this turn. */
export const tileToShoot = (battle: Battle, unit: BattleUnit, target: BattleUnit, moveRange: number): Tile => {
  if (canShootSomeoneFrom(battle, unit, unit.tile)) return unit.tile
  const shots = walkablePaths(battle, unit, moveRange).filter((path) => canShootSomeoneFrom(battle, unit, endOf(path)))
  if (shots.length === 0) return tileToAttack(battle, unit, target, moveRange)
  return endOf(lowestScore(shots, shootingScore(battle, unit, target)))
}

/** 1 for a tile that has the problem, 0 for one that doesn't, so tiles without it sort first. */
const penaltyIf = (hasProblem: boolean): number => {
  return hasProblem ? 1 : 0
}

/**
 * The ranking from the top of this file, as a function from a walk to its
 * list of numbers (lower is better, the first number matters most).
 * The danger zones are worked out once here, not once per tile.
 */
const shootingScore = (battle: Battle, unit: BattleUnit, target: BattleUnit): (path: Path) => number[] => {
  const reach = meleeReach(battle)
  const isBehindGuardian = behindGuardianTest(battle, unit)
  const heroes = livingPlayers(battle)
  const isNextToAHero = (tile: Tile) => heroes.some((hero) => distance(hero.tile, tile) === 1)

  return (path) => {
    const tile = endOf(path)
    return [
      penaltyIf(isNextToAHero(tile)), // a. right next to an adventurer
      penaltyIf(!canHitFrom(battle.map, tile, unit, target)), // b. no shot at the favorite target
      penaltyIf(reach.has(tileKey(tile))), // c. inside the adventurers' melee reach next turn
      penaltyIf(!isBehindGuardian(tile)), // d. not behind a guardian
      stepsWalked(path), // e. steps walked
    ]
  }
}

/** How many steps a walk takes. The path includes the tile it starts on, so that one doesn't count. */
const stepsWalked = (path: Path): number => {
  return path.length - 1
}

/** The walk with the lowest score, comparing the numbers in order. The first one found wins a tie. */
const lowestScore = (paths: Path[], score: (path: Path) => number[]): Path => {
  const scored = paths.map((path) => ({ path, score: score(path) }))
  return scored.reduce((best, each) => (compareScoreLists(each.score, best.score) < 0 ? each : best)).path
}
