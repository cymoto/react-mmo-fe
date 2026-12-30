/**
 * The fight on deck while a sea battle waits (see boarding.ts): running its commands,
 * and going on at sea once it's over.
 *
 * A deck command is any grid battle command (walk, attack, cast, use an item, end turn,
 * answer the parry game; see core/battleCommands.ts). It runs on the boarding's battle with
 * the sea battle's own seeded dice (and the moved-on seed is saved back). When the deck
 * fight is won or lost:
 * - the two ships are sorted out (finishBoarding in boarding.ts),
 * - if a pirate boarded on the enemy turn, the enemy ships still to act take their turn,
 *   and then the player's next turn starts (continueEnemyTurn in naval/turns.ts).
 * A command with no fight on deck, or one that changes nothing, hands back the very same battle.
 */
import type { BattleCommand } from '../../core/battleCommands'
import { SeededDice } from '../../core/random'
import { finishBoarding } from './boardingOutcome'
import type { NavalBattle } from '../navalBattle'
import { continueEnemyTurn } from '../turns'

/** Runs one grid battle command on the fight on deck (see the top of this file). */
export const runBoardingCommand = (battle: NavalBattle, command: BattleCommand): NavalBattle => {
  const boarding = battle.boarding
  if (!boarding || boarding.battle.result !== 'fighting' || battle.result) return battle
  const dice = new SeededDice(battle.seed)
  const deck = command(boarding.battle, dice)
  // A command that changed nothing (like a walk out of reach) gives back the very same deck battle.
  if (deck === boarding.battle) return battle
  // Each command starts the screen's list of things to play back afresh (see naval/events.ts).
  const next: NavalBattle = { ...battle, boarding: { ...boarding, battle: deck }, events: [] }
  const after = deck.result === 'fighting' ? next : afterTheFight(next, boarding.enemyShipsLeft, dice)
  return { ...after, seed: dice.seed }
}

/** The fight on deck is over: sort out the ships, then let the rest of the enemy turn go on if it was the enemy's. */
const afterTheFight = (battle: NavalBattle, enemyShipsLeft: string[] | null, dice: SeededDice): NavalBattle => {
  const finished = finishBoarding(battle)
  if (enemyShipsLeft === null || finished.result) return finished
  return continueEnemyTurn(finished, enemyShipsLeft, dice)
}
