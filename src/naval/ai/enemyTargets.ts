/**
 * What an enemy ship fires at, or boards, from where it is (steps 2 and 3 of the plan in enemyTurn.ts).
 *
 * - Each broadside that has a target fires at the one with the least hull.
 * - It boards if its rough odds (boardingChance) are at least AI_BOARDING_MIN_CHANCE; otherwise
 *   it fires its rifles at the ship in range with the most riflemen (riflemen go for
 *   riflemen first, n).
 */
import { AI_BOARDING_MIN_CHANCE } from '../../config/naval'
import type { SeededDice } from '../../core/random'
import { boardShip } from '../boarding/boarding'
import { fireBroadside } from '../cannons'
import { findShip, type NavalBattle } from '../navalBattle'
import { fireRifles } from '../rifles'
import type { Broadside } from '../ships'
import { shipOptions } from '../shipOptions'

/** Fires that broadside at the target with the least hull, if there is one. */
export const fireBestBroadside = (battle: NavalBattle, shipId: string, side: Broadside, dice: SeededDice): NavalBattle => {
  const ship = findShip(battle, shipId)
  if (!ship) return battle
  const targets = shipOptions(battle, ship)[side]
  const weakest = [...targets].sort((a, b) => a.hull - b.hull)[0]
  return weakest ? fireBroadside(battle, shipId, side, weakest.id, dice) : battle
}

/** Boards when the odds are good, otherwise fires the rifles at the ship with the most riflemen. */
export const boardOrShoot = (battle: NavalBattle, shipId: string, dice: SeededDice): NavalBattle => {
  const ship = findShip(battle, shipId)
  if (!ship || battle.result) return battle
  const options = shipOptions(battle, ship)
  const bestBoarding = [...options.board].sort((a, b) => b.chance - a.chance)[0]
  if (bestBoarding && bestBoarding.chance >= AI_BOARDING_MIN_CHANCE) return boardShip(battle, shipId, bestBoarding.ship.id)
  const mostRiflemen = [...options.rifles].sort((a, b) => b.riflemen - a.riflemen || a.hull - b.hull)[0]
  return mostRiflemen ? fireRifles(battle, shipId, mostRiflemen.id, dice) : battle
}
