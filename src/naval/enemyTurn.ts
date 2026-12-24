/**
 * The enemy's turn: a simple plan for each enemy ship, one after another.
 *
 * 1. Sail: look at every place it could end up (and staying put), and pick the
 *    one where it could do the most: working cannons for each broadside that
 *    would have a target, riflemen if a ship is in rifle range, and a big
 *    bonus if it could board with good odds. If nothing is in reach anywhere,
 *    it sails as close as it can to the nearest player ship.
 * 2. Fire each broadside that has a target, at the one with the least hull.
 * 3. Board if the odds are at least AI_BOARDING_MIN_CHANCE; otherwise fire
 *    its rifles at the ship in range with the most riflemen (riflemen go for
 *    riflemen first, n).
 */
import { distance } from '../battle/grid'
import { AI_BOARDING_MIN_CHANCE, AI_BOARDING_SCORE, CANNON_DAMAGE, CANNON_HIT_CHANCE, RIFLE_KILL_CHANCE } from '../config/naval'
import type { SeededDice } from '../core/random'
import { boardShip } from './boarding'
import { fireBroadside } from './cannons'
import { courses, moveShip, type Course } from './movement'
import { findShip, shipsOf, withShip, type NavalBattle } from './navalBattle'
import { fireRifles } from './rifles'
import { workingCannons, type Broadside, type Ship } from './ships'
import { shipOptions } from './shipOptions'

/** Every enemy ship takes its turn, in order, until the battle ends. */
export function runEnemyTurn(battle: NavalBattle, dice: SeededDice): NavalBattle {
  let next = battle
  for (const { id } of shipsOf(battle, 'enemy')) {
    const ship = findShip(next, id)
    if (next.result || !ship || ship.side !== 'enemy') continue
    next = takeShipTurn(next, ship, dice)
  }
  return next
}

/** One enemy ship's turn: sail, broadsides, then board or rifles. */
function takeShipTurn(battle: NavalBattle, ship: Ship, dice: SeededDice): NavalBattle {
  let next = sailBestCourse(battle, ship)
  for (const side of ['port', 'starboard'] as Broadside[]) next = fireBestBroadside(next, ship.id, side, dice)
  return boardOrShoot(next, ship.id, dice)
}

/** Sails to the best place found (or stays, if staying is best). */
function sailBestCourse(battle: NavalBattle, ship: Ship): NavalBattle {
  const stay: Course = { tile: ship.tile, facing: ship.facing, steps: 0, path: [ship.tile] }
  let best = stay
  let bestRank = rankCourse(battle, ship, stay)
  for (const course of courses(battle, ship)) {
    const rank = rankCourse(battle, ship, course)
    if (isBetter(rank, bestRank)) {
      best = course
      bestRank = rank
    }
  }
  return best === stay ? battle : moveShip(battle, ship.id, best.path)
}

/** How good a place is: first how much it could attack from there, then how close it is to the nearest player ship. */
interface Rank {
  score: number
  gap: number
}

/** True when this course beats the best so far: more harm, or as much harm but closer to the player. */
function isBetter(rank: Rank, best: Rank): boolean {
  return rank.score > best.score || (rank.score === best.score && rank.gap < best.gap)
}

/** How good a course is: the harm the ship could do from its end, and how far that is from the nearest player ship. */
function rankCourse(battle: NavalBattle, ship: Ship, course: Course): Rank {
  const there = { ...ship, tile: course.tile, facing: course.facing, hasMoved: true }
  return { score: attackScore(withShip(battle, there), there), gap: gapToNearestPlayer(battle, course) }
}

/** Roughly how much harm the ship could do from where it is now. */
function attackScore(battle: NavalBattle, ship: Ship): number {
  const options = shipOptions(battle, ship)
  const broadside = workingCannons(ship) * CANNON_HIT_CHANCE * CANNON_DAMAGE
  const sides = (options.port.length > 0 ? 1 : 0) + (options.starboard.length > 0 ? 1 : 0)
  const rifles = options.rifles.length > 0 ? ship.riflemen * RIFLE_KILL_CHANCE : 0
  const boarding = options.board.some((option) => option.chance >= AI_BOARDING_MIN_CHANCE) ? AI_BOARDING_SCORE : 0
  return sides * broadside + rifles + boarding
}

/** How many tiles from the course's end to the nearest player ship. */
function gapToNearestPlayer(battle: NavalBattle, course: Course): number {
  return Math.min(...shipsOf(battle, 'player').map((player) => distance(player.tile, course.tile)))
}

/** Fires that broadside at the target with the least hull, if there is one. */
function fireBestBroadside(battle: NavalBattle, shipId: string, side: Broadside, dice: SeededDice): NavalBattle {
  const ship = findShip(battle, shipId)
  if (!ship) return battle
  const targets = shipOptions(battle, ship)[side]
  const weakest = [...targets].sort((a, b) => a.hull - b.hull)[0]
  return weakest ? fireBroadside(battle, shipId, side, weakest.id, dice) : battle
}

/** Boards when the odds are good, otherwise fires the rifles at the ship with the most riflemen. */
function boardOrShoot(battle: NavalBattle, shipId: string, dice: SeededDice): NavalBattle {
  const ship = findShip(battle, shipId)
  if (!ship || battle.result) return battle
  const options = shipOptions(battle, ship)
  const bestBoarding = [...options.board].sort((a, b) => b.chance - a.chance)[0]
  if (bestBoarding && bestBoarding.chance >= AI_BOARDING_MIN_CHANCE) return boardShip(battle, shipId, bestBoarding.ship.id, dice)
  const mostRiflemen = [...options.rifles].sort((a, b) => b.riflemen - a.riflemen || a.hull - b.hull)[0]
  return mostRiflemen ? fireRifles(battle, shipId, mostRiflemen.id, dice) : battle
}
