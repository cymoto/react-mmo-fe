/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * This file only sends each action on: a grid battle command to the battle it names
 * (below), any other action to its rule in the rule book (ruleBook.ts). The rules
 * themselves live in their feature folders (economy, heroes, gear, map, port, quests, battle, mail).
 *
 * Rules here never touch React, timers, Math.random or the real clock.
 * The time always comes in on the action ("now"), so the same action
 * always gives the same result. That keeps the rules easy to test and
 * lets a server run them later.
 */
import type { Action, BattleTarget } from './actions'
import type { GameState } from './gameState'
import { battleCommandOf, isBattleAction, type BattleAction, type BattleCommand } from './battleCommands'
import { ruleFor } from './ruleBook'
import { runFightCommand } from '../map/raids/fightBattles'
import { runBattleCommand } from '../quests/battleStop'
import { boardingFightCommand } from '../port/raids/navalFightBattles'
import { runAidBoardingCommand } from '../quests/aid/aidSea'

/** Returns the state after the action. The state passed in is never changed. */
export const applyAction = (state: GameState, action: Action): GameState => {
  // Grid battle commands all go the same way (see applyBattleAction below).
  if (isBattleAction(action)) return applyBattleAction(state, action)
  const rule = ruleFor(action)
  // An action this version doesn't know (like the old switchWeapon, from before everyone had one weapon) changes nothing.
  return rule ? rule(state, action) : state
}

// ---------------------------------------------------------------------------
// Grid battle commands
// ---------------------------------------------------------------------------

/**
 * A command in a grid battle: the quest's battle, a garrison fight's
 * battle when the action names a fight, or the fight on deck in a naval fight's
 * sea battle when it names a boarding. Either way the battle and its
 * seeded dice are handed to the command (see core/battleCommands.ts), and the
 * result is put back (see runBattleCommand in quests/battleStop.ts and
 * runFightCommand in map/raids/fightBattles.ts).
 */
const applyBattleAction = (state: GameState, action: BattleAction): GameState => {
  const command = battleCommandOf(action)
  return command ? runOnTarget(state, action, command) : state
}

/**
 * Runs the command on a naval fight's boarding battle if the action names one, else on the boarding
 * battle in an aid quest's sea fight if it names that, else on a garrison fight's battle if it names
 * a fight (a string), otherwise on the quest's.
 */
const runOnTarget = (state: GameState, target: BattleTarget, command: BattleCommand): GameState => {
  if (typeof target.boarding === 'string') return boardingFightCommand(state, target.boarding, command)
  if (typeof target.aidBoarding === 'string') return runAidBoardingCommand(state, target.aidBoarding, command)
  if (typeof target.fight === 'string') return runFightCommand(state, target.fight, command)
  return runBattleCommand(state, String(target.quest ?? ''), command)
}
