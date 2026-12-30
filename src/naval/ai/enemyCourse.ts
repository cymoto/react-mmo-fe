/**
 * Where an enemy ship sails on its turn (step 1 of the plan in enemyTurn.ts).
 *
 * It looks at every place it could end up with its moves left (and
 * staying put), and picks the one where its guns not yet fired could do the
 * most: working cannons for each broadside that would have a target,
 * riflemen if a ship is in rifle range (right alongside, sharing a side), and a big bonus if it could board
 * with good odds. Of the places that are equally good for shooting, it takes
 * the one with the fewest steps, to keep moves for later. If nothing is in
 * reach anywhere (or it has fired everything), it sails as close as it can
 * to the nearest player ship. At a port raid the port's wall cannons count
 * as player ships to close in on and fire at (they can't be shot with rifles
 * or boarded), and the beach is never a place it can sail to.
 * The cannons it counts are the ones its crew can work (see cannonsReadyOn:
 * one sailor steers, each cannon fired takes one more).
 */
import { distance } from '../../battle/grid'
import { AI_BOARDING_MIN_CHANCE, AI_BOARDING_SCORE, CANNON_DAMAGE, CANNON_HIT_CHANCE, RIFLE_KILL_CHANCE } from '../../config/naval'
import { courses, moveShip, type Course } from '../movement'
import { shipsOf, withShip, type NavalBattle } from '../navalBattle'
import { cannonsReadyOn, type Broadside, type Ship } from '../ships'
import { shipOptions } from '../shipOptions'

/** Sails to the best place found (or stays, if staying is best). */
export const sailBestCourse = (battle: NavalBattle, ship: Ship): NavalBattle => {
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
const isBetter = (rank: Rank, best: Rank): boolean => {
  if (rank.score !== best.score) return rank.score > best.score
  const [first, second] = rank.score > 0 ? (['steps', 'gap'] as const) : (['gap', 'steps'] as const)
  if (rank[first] !== best[first]) return rank[first] < best[first]
  return rank[second] < best[second]
}

/** How good a course is: the harm the ship could do from its end, how far that is from the nearest player ship, and its steps. */
const rankCourse = (battle: NavalBattle, ship: Ship, course: Course): Rank => {
  const there = { ...ship, tile: course.tile, facing: course.facing, movesUsed: (ship.movesUsed ?? 0) + course.steps }
  return { score: attackScore(withShip(battle, there), there), gap: gapToNearestPlayer(battle, course), steps: course.steps }
}

/** Roughly how much harm the ship could do from where it is now, with the guns it hasn't fired yet this turn. */
const attackScore = (battle: NavalBattle, ship: Ship): number => {
  const options = shipOptions(battle, ship)
  const sidesWithTargets = (['port', 'starboard'] as Broadside[]).filter((side) => options[side].length > 0)
  const cannons = cannonsReadyOn(ship, sidesWithTargets) * CANNON_HIT_CHANCE * CANNON_DAMAGE
  const rifles = options.rifles.length > 0 ? ship.riflemen * RIFLE_KILL_CHANCE : 0
  const boarding = options.board.some((option) => option.chance >= AI_BOARDING_MIN_CHANCE) ? AI_BOARDING_SCORE : 0
  return cannons + rifles + boarding
}

/** How many tiles from the course's end to the nearest player ship. */
const gapToNearestPlayer = (battle: NavalBattle, course: Course): number => {
  return Math.min(...shipsOf(battle, 'player').map((player) => distance(player.tile, course.tile)))
}
