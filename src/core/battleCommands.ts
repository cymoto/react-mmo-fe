/**
 * Battle actions turned into battle commands.
 *
 * A battle action (move, attack, cast, end turn...) is a plain message the
 * screen sends. A battle command is the rule it stands for: a function that
 * takes a battle and the seeded dice and gives back the battle after it
 * (the rules themselves are in battle/turns/playerTurn.ts, and items/battleItems.ts for items).
 *
 * Splitting the two lets every place that holds a battle run the same
 * commands: a quest's battle, a garrison fight's, a naval fight's boarding battle
 * (all in core/applyAction.ts), and the Info tab's battle playgrounds, which keep
 * their battles on the screen.
 */
import { answerParry, attackUnit, cancelMove, castSpell, castSpellAt, dashTo, endTurn, moveUnit, shootPistolAt, waitUnit } from '../battle/turns/playerTurn'
import type { Battle } from '../battle/battleState'
import { giveUpBattle } from '../battle/turns/giveUp'
import { useItem } from '../items/battleItems'
import { isFaeTalentId, useFaeTalent } from '../uniqueHeroes/combat/talents/useFaeTalent'
import { bodyguardAlly } from '../uniqueHeroes/combat/bodyguard'
import type { Action } from './actions'
import type { SeededDice } from './random'

/** One battle command: takes the battle and the dice, gives back the battle after it. */
export type BattleCommand = (battle: Battle, dice: SeededDice) => Battle

/**
 * The types of the actions that are commands in a grid battle. applyAction sends
 * every one of them to battleCommandOf, so a new battle command needs its type here too.
 */
export const BATTLE_ACTION_TYPES = ['moveUnit', 'cancelMove', 'attackUnit', 'shootPistol', 'dash', 'useFaeTalent', 'bodyguard', 'castSpell', 'castSpellAt', 'waitUnit', 'endTurn', 'giveUpBattle', 'answerParry', 'useItem'] as const

/** The actions that are commands in a grid battle. */
export type BattleAction = Extract<Action, { type: (typeof BATTLE_ACTION_TYPES)[number] }>

/** True when the action is a command in a grid battle (one of BATTLE_ACTION_TYPES). */
export const isBattleAction = (action: Action): action is BattleAction => {
  // The list holds exact type names; widening it to plain strings lets any action's type be looked up in it.
  return (BATTLE_ACTION_TYPES as readonly string[]).includes(action.type)
}

/** The battle command an action stands for, or null if the action isn't a battle command. */
export const battleCommandOf = (action: Action): BattleCommand | null => {
  switch (action.type) {
    case 'moveUnit':
      return (battle) => moveUnit(battle, action.unit, action.to)
    case 'cancelMove':
      return (battle) => cancelMove(battle, action.unit)
    case 'attackUnit':
      return (battle, dice) => attackUnit(battle, action.unit, action.target, dice, action.aim, action.strike)
    case 'shootPistol':
      // The default captain's pistol: its own action, apart from his sword (see battle/boarding/captainTurn.ts).
      return (battle, dice) => shootPistolAt(battle, action.unit, action.target, dice, action.aim)
    case 'dash':
      // Noelani's Dash: a straight line to a free tile (see uniqueHeroes/combat/dash.ts).
      return (battle, dice) => dashTo(battle, action.unit, action.to, dice)
    case 'useFaeTalent':
      // Vairess's Fae talents (see uniqueHeroes/combat/talents/). The id comes from outside the rules, so an unknown one changes nothing.
      return (battle, dice) => (isFaeTalentId(action.talent) ? useFaeTalent(battle, action.unit, action.talent, action.target, dice) : battle)
    case 'bodyguard':
      // Penelope's Bodyguard on the ally next to her (see uniqueHeroes/combat/bodyguard.ts).
      return (battle, dice) => bodyguardAlly(battle, action.unit, action.ally, dice)
    case 'castSpell':
      return (battle, dice) => castSpell(battle, action.unit, action.spell, action.target, dice, action.attempt)
    case 'castSpellAt':
      return (battle, dice) => castSpellAt(battle, action.unit, action.spell, action.at, dice, action.attempt)
    case 'waitUnit':
      return (battle, dice) => waitUnit(battle, action.unit, dice)
    case 'endTurn':
      return (battle, dice) => endTurn(battle, dice)
    case 'giveUpBattle':
      // The battle is lost; whoever keeps it ends it with its usual loss rules (see battle/turns/giveUp.ts).
      return (battle) => giveUpBattle(battle)
    case 'answerParry':
      // The keys come from outside the rules (the screen now, the network later), so anything but a list counts as no keys.
      return (battle, dice) => answerParry(battle, Array.isArray(action.keys) ? action.keys : [], dice)
    case 'useItem':
      // An item (a potion) on the unit itself or an ally in reach; it doesn't end their go (see items/battleItems.ts).
      return (battle) => useItem(battle, action.unit, action.item, action.target)
    default:
      return null
  }
}
