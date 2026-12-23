/**
 * Battle actions turned into battle commands.
 *
 * A battle action (move, attack, cast, end turn...) is a plain message the
 * screen sends. A battle command is the rule it stands for: a function that
 * takes a battle and the seeded dice and gives back the battle after it
 * (the rules themselves are in battle/playerTurn.ts).
 *
 * Splitting the two lets every place that holds a battle run the same
 * commands: a quest's battle, a garrison fight's (both in core/applyAction.ts),
 * and the Info tab's battle playground, which keeps its battle on the screen.
 */
import { answerParry, attackUnit, cancelMove, castSpell, castSpellAt, endTurn, moveUnit, switchWeapon, waitUnit } from '../battle/playerTurn'
import type { Battle } from '../battle/battleState'
import type { Action } from './actions'
import type { SeededDice } from './random'

/** One battle command: takes the battle and the dice, gives back the battle after it. */
export type BattleCommand = (battle: Battle, dice: SeededDice) => Battle

/** The actions that are commands in a grid battle. */
export type BattleAction = Extract<
  Action,
  { type: 'moveUnit' | 'cancelMove' | 'attackUnit' | 'castSpell' | 'castSpellAt' | 'switchWeapon' | 'waitUnit' | 'endTurn' | 'answerParry' }
>

/** The battle command an action stands for, or null if the action isn't a battle command. */
export function battleCommandOf(action: Action): BattleCommand | null {
  switch (action.type) {
    case 'moveUnit':
      return (battle) => moveUnit(battle, action.unit, action.to)
    case 'cancelMove':
      return (battle) => cancelMove(battle, action.unit)
    case 'attackUnit':
      return (battle, dice) => attackUnit(battle, action.unit, action.target, dice, action.aim)
    case 'castSpell':
      return (battle, dice) => castSpell(battle, action.unit, action.spell, action.target, dice, action.attempt)
    case 'castSpellAt':
      return (battle, dice) => castSpellAt(battle, action.unit, action.spell, action.at, dice, action.attempt)
    case 'switchWeapon':
      return (battle) => switchWeapon(battle, action.unit)
    case 'waitUnit':
      return (battle, dice) => waitUnit(battle, action.unit, dice)
    case 'endTurn':
      return (battle, dice) => endTurn(battle, dice)
    case 'answerParry':
      // The keys come from outside the rules (the screen now, the network later), so anything but a list counts as no keys.
      return (battle, dice) => answerParry(battle, Array.isArray(action.keys) ? action.keys : [], dice)
    default:
      return null
  }
}
