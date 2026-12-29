/**
 * Ending your turn: the enemies take theirs, then it's your turn again.
 * The turn also ends by itself once every standing adventurer has acted.
 *
 * During the enemy turn, a hit on an adventurer with a lance and shield
 * pauses for the parry arrow game; answerParry carries the turn on.
 */
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, isPausedOrOver, livingUnits, type Battle } from '../battleState'
import { enemiesAct, runEnemyPhase } from './enemyPhase'
import { parryMatches, type PendingParry } from '../attacks/parry'
import { startPlayerTurn } from './newTurn'
import { strike } from '../attacks/strike'
import { counterAttack } from '../attacks/counterAttack'

/** The enemies take their turn, then it's your turn again. */
export const endTurn = (battle: Battle, dice: SeededDice): Battle => {
  if (isPausedOrOver(battle)) return battle
  return afterEnemyTurn(runEnemyPhase(battle, dice))
}

/**
 * The answer to the parry arrow game: the keys pressed, like ["up", "left"].
 * The right arrows in order block the hit; anything else lets it land. Then
 * the rest of the enemies take their turn (which may pause for another parry).
 */
export const answerParry = (battle: Battle, keys: readonly string[], dice: SeededDice): Battle => {
  const parry = battle.parry
  if (battle.result !== 'fighting' || !parry) return battle
  const answered = resolveParry({ ...battle, parry: null }, parry, keys, dice)
  const notes = { slow: parry.slow, shielded: parry.shielded }
  return afterEnemyTurn(enemiesAct(answered, parry.enemiesLeft, notes, dice))
}

/**
 * The parried hit: blocked with the right arrows, landing otherwise. If either side has fallen
 * (or gone) since the arrow game came up, there's no hit left to block, so nothing happens.
 */
const resolveParry = (battle: Battle, parry: PendingParry, keys: readonly string[], dice: SeededDice): Battle => {
  const attacker = findUnit(battle, parry.attackerId)
  const target = findUnit(battle, parry.targetId)
  if (!attacker || !target || attacker.hp <= 0 || target.hp <= 0) return battle
  // Every arrow right: the hit is blocked, and a hero with a counter-attack weapon hits back (see counterAttack.ts).
  if (parryMatches(parry.arrows, keys)) return counterAttack(addLog(battle, `${target.name} parries ${attacker.name}!`), attacker.id, target.id, dice)
  // The parry card already showed this attack, so it gets no second fight scene.
  return strike(battle, attacker.id, target.id, dice, { halved: parry.shielded, showScene: false })
}

/** Once the enemies are done (and not paused on a parry), it's your turn again. */
const afterEnemyTurn = (battle: Battle): Battle => {
  return battle.result === 'fighting' && !battle.parry ? startPlayerTurn(battle) : battle
}

/** When every standing adventurer has acted, the turn ends by itself. */
export const endTurnIfEveryoneActed = (battle: Battle, dice: SeededDice): Battle => {
  const everyoneActed = livingUnits(battle, 'party').every((unit) => unit.acted)
  return everyoneActed ? endTurn(battle, dice) : battle
}
