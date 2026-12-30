/**
 * The enemy's turn: a simple plan for each enemy ship, one after another.
 * Like the player's ships, it can sail, fire, and sail on with the moves it
 * has left, so it goes round these steps until they change nothing:
 *
 * 1. Sail to the best place it can reach (enemyCourse.ts).
 * 2. Fire each broadside that has a target, then board or fire its rifles (enemyTargets.ts).
 *
 * Boarding starts a fight on the player's ship's deck, which the player plays out (see
 * boarding/boarding.ts). The enemy turn stops there, and the ships that haven't had their turn yet
 * are kept on the boarding (enemyShipsLeft), to go once the fight is over.
 */
import { AI_MAX_ROUNDS } from '../../config/naval'
import type { SeededDice } from '../../core/random'
import { sailBestCourse } from './enemyCourse'
import { boardOrShoot, fireBestBroadside } from './enemyTargets'
import { canStillAct, findShip, shipsOf, type NavalBattle } from '../navalBattle'
import type { Broadside } from '../ships'

/**
 * The enemy ships with these ids take their turns, in order (every enemy ship, if no list is
 * given), until the battle ends or one of them boards: then the rest wait on the boarding.
 */
export const runEnemyTurn = (battle: NavalBattle, dice: SeededDice, queue: readonly string[] = shipsOf(battle, 'enemy').map((ship) => ship.id)): NavalBattle => {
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
const withShipsLeft = (battle: NavalBattle, shipsLeft: string[]): NavalBattle => {
  return battle.boarding ? { ...battle, boarding: { ...battle.boarding, enemyShipsLeft: shipsLeft } } : battle
}

/** One enemy ship's turn: sail and fire, again and again, until a round changes nothing (or the battle ends). */
const takeShipTurn = (battle: NavalBattle, shipId: string, dice: SeededDice): NavalBattle => {
  let next = battle
  for (let round = 0; round < AI_MAX_ROUNDS; round++) {
    const before = next
    next = sailThenFire(next, shipId, dice)
    if (next === before || next.result || next.boarding) break
  }
  return next
}

/** One round: sail to the best place, fire each broadside that bears, then board or fire the rifles. */
const sailThenFire = (battle: NavalBattle, shipId: string, dice: SeededDice): NavalBattle => {
  const ship = findShip(battle, shipId)
  if (!ship || !canStillAct(battle, ship)) return battle
  let next = sailBestCourse(battle, ship)
  for (const side of ['port', 'starboard'] as Broadside[]) next = fireBestBroadside(next, shipId, side, dice)
  return boardOrShoot(next, shipId, dice)
}
