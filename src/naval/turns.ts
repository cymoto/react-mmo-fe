/**
 * Turns: the player gives each of their ships its orders (sailing, firing and
 * sailing again, in any order, until it runs out or the player says it's
 * done), then presses End turn (the sea battle screen presses it by itself once every ship is done, allShipsDone in shipOptions.ts). The enemy ships then take their turn (ai/enemyTurn.ts), and a new player
 * turn starts. At the start of each side's turn that side's ships get their
 * moves and shots back, and every ship's riflemen can fire again (they fire
 * once a turn, and shooting back counts, n).
 *
 * When a pirate boards one of the player's ships on the enemy turn, the turn stops
 * there while the fight on deck is played out (see boarding/boarding.ts). Once it's over,
 * boarding/boardingBattle.ts calls continueEnemyTurn with the enemy ships still to act.
 */
import type { SeededDice } from '../core/random'
import { runEnemyTurn } from './ai/enemyTurn'
import { findShip, shipsOf, withLog, withShip, type NavalBattle } from './navalBattle'
import { readyForTurn, type NavalSide } from './ships'

/** Ends the player's turn: the enemy sails and fires, then the player's next turn starts. Not while a fight on deck is on. */
export const endPlayerTurn = (battle: NavalBattle, dice: SeededDice): NavalBattle => {
  if (battle.result || battle.boarding) return battle
  const enemyTurn = startSideTurn(withLog(battle, 'The enemy fleet moves.'), 'enemy')
  return continueEnemyTurn(enemyTurn, shipsOf(enemyTurn, 'enemy').map((ship) => ship.id), dice)
}

/**
 * The enemy ships in `queue` take their turns, then the player's next turn starts, unless
 * the battle ends or a pirate boards (then it waits there for the fight on deck).
 */
export const continueEnemyTurn = (battle: NavalBattle, queue: readonly string[], dice: SeededDice): NavalBattle => {
  const afterEnemy = runEnemyTurn(battle, dice, queue)
  if (afterEnemy.result || afterEnemy.boarding) return afterEnemy
  const turn = afterEnemy.turn + 1
  return withLog(startSideTurn({ ...afterEnemy, turn }, 'player'), `Turn ${turn}: your fleet's orders.`)
}

/** Marks one ship as done for this turn (the player's Done button). Hands back the same battle if it already is. */
export const finishShip = (battle: NavalBattle, shipId: string): NavalBattle => {
  const ship = findShip(battle, shipId)
  if (!ship || ship.done || battle.result) return battle
  return withShip(battle, { ...ship, done: true })
}

/** That side's ships get all their moves and shots back, and every ship's riflemen may fire again. */
const startSideTurn = (battle: NavalBattle, side: NavalSide): NavalBattle => {
  const ships = battle.ships.map((ship) => (ship.side === side ? readyForTurn(ship) : { ...ship, riflesFired: false }))
  return { ...battle, ships }
}
