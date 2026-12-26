/**
 * "Go after the biggest group": how Naeruhn, the dragon boss, picks its move.
 * It's used by any enemy with the flame breath (see src/battle/abilities/flameBreath.ts).
 *
 * The rule, each turn:
 * 1. Look at every tile the dragon could stop on this turn (staying put too)
 *    and every way it could breathe from there (up, right, down, left), and
 *    count the heroes the 3 x 3 square would catch.
 * 2. If the best square catches FLAME_BREATH_MIN_TARGETS heroes or more
 *    (2, see src/config/dragon.ts), walk there and breathe fire. On a tie it
 *    takes the shorter walk, then the first direction in BREATH_DIRECTIONS.
 * 3. Otherwise it uses its claws: it heads for the hero standing in the
 *    biggest group (the most heroes in the 3 x 3 square around them; the
 *    nearest one on a tie) and claws them if it gets next to them, or
 *    whichever hero it does end up next to (the weakest).
 *
 * A dragon that's asleep (a sentry waiting) or running away doesn't use it.
 */
import type { Battle } from '../../battleState'
import { FLAME_BREATH_MIN_TARGETS } from '../../../config/dragon'
import { BREATH_DIRECTIONS, breathTargets, type BreathDirection } from '../../abilities/flameBreath'
import type { Tile } from '../../grid'
import type { BattleUnit } from '../../units'
import { livingPlayers, stepCounter } from '../senses/battleView'
import type { AiMode } from '../brain'
import { endOf, tileToAttack, walkablePaths, type Path } from './movement'
import { walkThenHit, type AiPlan } from '../plan'
import { compareNumbers, inOrder, type Ranking } from './ranking'

/** One place the dragon could breathe from: the walk there, which way it breathes, and how many heroes it would catch. */
interface BreathSpot {
  path: Path
  direction: BreathDirection
  caught: number
}

/** The modes in which a dragon won't breathe or chase: asleep, or running away. */
const RESTING_MODES: AiMode[] = ['waiting', 'fleeing']

/**
 * The dragon's plan this turn (breathe on the biggest group, or claw), or null for a
 * unit without the flame breath, or one asleep or running away (its usual mode plan is used then).
 */
export function breathPlan(battle: Battle, unit: BattleUnit, mode: AiMode, moveRange: number): AiPlan | null {
  if (unit.ability?.kind !== 'flameBreath' || RESTING_MODES.includes(mode)) return null
  const spot = bestBreathSpot(battle, unit, moveRange)
  if (spot && spot.caught >= FLAME_BREATH_MIN_TARGETS) return { mode, moveTo: endOf(spot.path), targetId: null, breath: spot.direction }
  return clawPlan(battle, unit, mode, moveRange)
}

/** The claws: walk toward the hero in the biggest group and hit whoever is next to the dragon at the end. */
function clawPlan(battle: Battle, unit: BattleUnit, mode: AiMode, moveRange: number): AiPlan | null {
  const target = biggestGroupTarget(battle, unit)
  if (!target) return null
  return walkThenHit(battle, unit, mode, tileToAttack(battle, unit, target, moveRange), target)
}

// ---------------------------------------------------------------------------
// Where to breathe from
// ---------------------------------------------------------------------------

/** The spot this turn whose breath catches the most heroes (shorter walk, then the first direction, on a tie). */
function bestBreathSpot(battle: Battle, unit: BattleUnit, moveRange: number): BreathSpot | undefined {
  const spots = walkablePaths(battle, unit, moveRange).flatMap((path) => spotsAlong(battle, unit, path))
  return [...spots].sort(inOrder([mostCaughtFirst, shorterWalkFirst]))[0]
}

/** The four ways the dragon could breathe at the end of this walk. */
function spotsAlong(battle: Battle, unit: BattleUnit, path: Path): BreathSpot[] {
  const end = endOf(path)
  const standingThere = { ...unit, tile: end }
  return BREATH_DIRECTIONS.map((direction) => ({ path, direction, caught: breathTargets(battle, standingThere, end, direction).length }))
}

const mostCaughtFirst: Ranking<BreathSpot> = (a, b) => compareNumbers(b.caught, a.caught)
const shorterWalkFirst: Ranking<BreathSpot> = (a, b) => compareNumbers(a.path.length, b.path.length)

// ---------------------------------------------------------------------------
// Who to chase
// ---------------------------------------------------------------------------

/**
 * The hero standing in the biggest group: the most heroes (them included) in the
 * 3 x 3 square around them. On a tie, the one fewest steps away, then the first listed.
 */
export function biggestGroupTarget(battle: Battle, unit: BattleUnit): BattleUnit | undefined {
  const stepsFromDragon = stepCounter(battle, unit.tile)
  const nearerFirst: Ranking<BattleUnit> = (a, b) => compareNumbers(stepsFromDragon(a.tile), stepsFromDragon(b.tile))
  return [...livingPlayers(battle)].sort(inOrder([biggerGroupFirst(battle), nearerFirst]))[0]
}

/**
 * Ranks heroes by the group they stand in, biggest first: how many heroes (them included)
 * stand in the 3 x 3 square around them. Also used by the 'crowd_hunter' tag (see targeting.ts).
 */
export function biggerGroupFirst(battle: Battle): Ranking<BattleUnit> {
  const heroes = livingPlayers(battle)
  return (a, b) => compareNumbers(groupSize(heroes, b.tile), groupSize(heroes, a.tile))
}

/** How many of the heroes stand in the 3 x 3 square centred on this tile. */
function groupSize(heroes: BattleUnit[], center: Tile): number {
  return heroes.filter((hero) => Math.abs(hero.tile.x - center.x) <= 1 && Math.abs(hero.tile.y - center.y) <= 1).length
}
