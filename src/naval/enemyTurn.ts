/**
 * The enemy's turn: a simple plan for each enemy ship, one after another.
 * Like the player's ships, it can sail, fire, and sail on with the moves it
 * has left, so it goes round these steps until they change nothing:
 *
 * 1. Sail: look at every place it could end up with its moves left (and
 *    staying put), and pick the one where its guns not yet fired could do the
 *    most: working cannons for each broadside that would have a target,
 *    riflemen if a ship is in rifle range, and a big bonus if it could board
 *    with good odds. Of the places that are equally good for shooting, it takes
 *    the one with the fewest steps, to keep moves for later. If nothing is in
 *    reach anywhere (or it has fired everything), it sails as close as it can
 *    to the nearest player ship. At a port raid the port's wall cannons count
 *    as player ships to close in on and fire at (they can't be shot with rifles
 *    or boarded), and the beach is never a place it can sail to.
 *    The cannons it counts are the ones its crew can work (see cannonsReadyOn:
 *    one sailor steers, each cannon fired takes one more).
 * 2. Fire each broadside that has a target, at the one with the least hull.
 * 3. Board if its rough odds (boardingChance) are at least AI_BOARDING_MIN_CHANCE; otherwise
 *    fire its rifles at the ship in range with the most riflemen (riflemen go for
 *    riflemen first, n).
 *
 * Boarding starts a fight on the player's ship's deck, which the player plays out (see
 * boarding.ts). The enemy turn stops there, and the ships that haven't had their turn yet
 * are kept on the boarding (enemyShipsLeft), to go once the fight is over.
 */
import { distance } from '../battle/grid'
import { AI_BOARDING_MIN_CHANCE, AI_BOARDING_SCORE, AI_MAX_ROUNDS, CANNON_DAMAGE, CANNON_HIT_CHANCE, RIFLE_KILL_CHANCE } from '../config/naval'
import type { SeededDice } from '../core/random'
import { boardShip } from './boarding'
import { fireBroadside } from './cannons'
import { courses, moveShip, type Course } from './movement'
import { canStillAct, findShip, shipsOf, withShip, type NavalBattle } from './navalBattle'
import { fireRifles } from './rifles'
import { cannonsReadyOn, type Broadside, type Ship } from './ships'
import { shipOptions } from './shipOptions'

/**
 * The enemy ships with these ids take their turns, in order (every enemy ship, if no list is
 * given), until the battle ends or one of them boards: then the rest wait on the boarding.
 */
export function runEnemyTurn(battle: NavalBattle, dice: SeededDice, queue: readonly string[] = shipsOf(battle, 'enemy').map((ship) => ship.id)): NavalBattle {
  let next = battle
  for (let index = 0; index < queue.length; index++) {
    const ship = findShip(next, queue[index])
    if (next.result) break
    if (!ship || ship.side !== 'enemy') continue
    next = takeShipTurn(next, ship.id, dice)
    if (next.boarding) return withShipsLeft(next, queue.slice(index + 1))
  }
  return next
}

/** The battle with the enemy ships still to act written on its boarding, for when the fight on deck is over. */
function withShipsLeft(battle: NavalBattle, shipsLeft: string[]): NavalBattle {
  return battle.boarding ? { ...battle, boarding: { ...battle.boarding, enemyShipsLeft: shipsLeft } } : battle
}

/** One enemy ship's turn: sail and fire, again and again, until a round changes nothing (or the battle ends). */
function takeShipTurn(battle: NavalBattle, shipId: string, dice: SeededDice): NavalBattle {
  let next = battle
  for (let round = 0; round < AI_MAX_ROUNDS; round++) {
    const before = next
    next = sailThenFire(next, shipId, dice)
    if (next === before || next.result || next.boarding) break
  }
  return next
}

/** One round: sail to the best place, fire each broadside that bears, then board or fire the rifles. */
function sailThenFire(battle: NavalBattle, shipId: string, dice: SeededDice): NavalBattle {
  const ship = findShip(battle, shipId)
  if (!ship || !canStillAct(battle, ship)) return battle
  let next = sailBestCourse(battle, ship)
  for (const side of ['port', 'starboard'] as Broadside[]) next = fireBestBroadside(next, shipId, side, dice)
  return boardOrShoot(next, shipId, dice)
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

/** How good a place is: how much it could attack from there, how close it is to the nearest player ship, and how many moves it takes. */
interface Rank {
  score: number
  gap: number
  steps: number
}

/**
 * True when this course beats the best so far: more harm first. With equal
 * harm: if it can shoot, fewer steps (moves kept for after firing), then closer;
 * if it can't, closer, then fewer steps.
 */
function isBetter(rank: Rank, best: Rank): boolean {
  if (rank.score !== best.score) return rank.score > best.score
  const [first, second] = rank.score > 0 ? (['steps', 'gap'] as const) : (['gap', 'steps'] as const)
  if (rank[first] !== best[first]) return rank[first] < best[first]
  return rank[second] < best[second]
}

/** How good a course is: the harm the ship could do from its end, how far that is from the nearest player ship, and its steps. */
function rankCourse(battle: NavalBattle, ship: Ship, course: Course): Rank {
  const there = { ...ship, tile: course.tile, facing: course.facing, movesUsed: (ship.movesUsed ?? 0) + course.steps }
  return { score: attackScore(withShip(battle, there), there), gap: gapToNearestPlayer(battle, course), steps: course.steps }
}

/** Roughly how much harm the ship could do from where it is now, with the guns it hasn't fired yet this turn. */
function attackScore(battle: NavalBattle, ship: Ship): number {
  const options = shipOptions(battle, ship)
  const sidesWithTargets = (['port', 'starboard'] as Broadside[]).filter((side) => options[side].length > 0)
  const cannons = cannonsReadyOn(ship, sidesWithTargets) * CANNON_HIT_CHANCE * CANNON_DAMAGE
  const rifles = options.rifles.length > 0 ? ship.riflemen * RIFLE_KILL_CHANCE : 0
  const boarding = options.board.some((option) => option.chance >= AI_BOARDING_MIN_CHANCE) ? AI_BOARDING_SCORE : 0
  return cannons + rifles + boarding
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
  if (bestBoarding && bestBoarding.chance >= AI_BOARDING_MIN_CHANCE) return boardShip(battle, shipId, bestBoarding.ship.id)
  const mostRiflemen = [...options.rifles].sort((a, b) => b.riflemen - a.riflemen || a.hull - b.hull)[0]
  return mostRiflemen ? fireRifles(battle, shipId, mostRiflemen.id, dice) : battle
}
