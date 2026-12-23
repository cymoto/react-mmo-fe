/**
 * Turns: the player gives each of their ships its orders, then presses End
 * turn. The enemy ships then take their turn (enemyTurn.ts), and a new player
 * turn starts. At the start of each side's turn that side's ships get their
 * moves and shots back, and every ship's riflemen can fire again (they fire
 * once a turn, and shooting back counts, n).
 */
import type { SeededDice } from '../core/random'
import { runEnemyTurn } from './enemyTurn'
import { withLog, type NavalBattle } from './navalBattle'
import { readyForTurn, type NavalSide } from './ships'

/** Ends the player's turn: the enemy sails and fires, then the player's next turn starts. */
export function endPlayerTurn(battle: NavalBattle, dice: SeededDice): NavalBattle {
  if (battle.result) return battle
  const afterEnemy = runEnemyTurn(startSideTurn(withLog(battle, 'The enemy fleet moves.'), 'enemy'), dice)
  if (afterEnemy.result) return afterEnemy
  const turn = afterEnemy.turn + 1
  return withLog(startSideTurn({ ...afterEnemy, turn }, 'player'), `Turn ${turn}: your fleet's orders.`)
}

/** That side's ships get all their moves and shots back, and every ship's riflemen may fire again. */
function startSideTurn(battle: NavalBattle, side: NavalSide): NavalBattle {
  const ships = battle.ships.map((ship) => (ship.side === side ? readyForTurn(ship) : { ...ship, riflesFired: false }))
  return { ...battle, ships }
}
