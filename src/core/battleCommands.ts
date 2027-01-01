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

/** The action in the Action list with this `type`, like MoveUnitAction for 'moveUnit'. */
type ActionOfType<T extends Action['type']> = Extract<Action, { type: T }>

/** For each kind of action that can be a battle command: how to turn one into its command. */
type CommandMakers = { [T in Action['type']]?: (action: ActionOfType<T>) => BattleCommand }

/**
 * Every battle command, one line each: the action's type, and the rule it runs.
 * A new battle command needs just a line here (plus its action interface in
 * core/actions/battleActions.ts and its line in the Action list): BATTLE_ACTION_TYPES,
 * isBattleAction and battleCommandOf all read this table.
 */
const COMMAND_MAKERS = {
  moveUnit: (action) => (battle) => moveUnit(battle, action.unit, action.to),
  cancelMove: (action) => (battle) => cancelMove(battle, action.unit),
  attackUnit: (action) => (battle, dice) => attackUnit(battle, action.unit, action.target, dice, action.aim, action.strike),
  // The default captain's pistol: its own action, apart from his sword (see battle/boarding/captainTurn.ts).
  shootPistol: (action) => (battle, dice) => shootPistolAt(battle, action.unit, action.target, dice, action.aim),
  // Noelani's Dash: a straight line to a free tile (see uniqueHeroes/combat/dash.ts).
  dash: (action) => (battle, dice) => dashTo(battle, action.unit, action.to, dice),
  // Vairess's Fae talents (see uniqueHeroes/combat/talents/). The id comes from outside the rules, so an unknown one changes nothing.
  useFaeTalent: (action) => (battle, dice) => (isFaeTalentId(action.talent) ? useFaeTalent(battle, action.unit, action.talent, action.target, dice) : battle),
  // Penelope's Bodyguard on the ally next to her (see uniqueHeroes/combat/bodyguard.ts).
  bodyguard: (action) => (battle, dice) => bodyguardAlly(battle, action.unit, action.ally, dice),
  castSpell: (action) => (battle, dice) => castSpell(battle, action.unit, action.spell, action.target, dice, action.attempt),
  castSpellAt: (action) => (battle, dice) => castSpellAt(battle, action.unit, action.spell, action.at, dice, action.attempt),
  waitUnit: (action) => (battle, dice) => waitUnit(battle, action.unit, dice),
  endTurn: () => (battle, dice) => endTurn(battle, dice),
  // The battle is lost; whoever keeps it ends it with its usual loss rules (see battle/turns/giveUp.ts).
  giveUpBattle: () => (battle) => giveUpBattle(battle),
  // The keys come from outside the rules (the screen now, the network later), so anything but a list counts as no keys.
  answerParry: (action) => (battle, dice) => answerParry(battle, Array.isArray(action.keys) ? action.keys : [], dice),
  // An item (a potion) on the unit itself or an ally in reach; it doesn't end their go (see items/battleItems.ts).
  useItem: (action) => (battle) => useItem(battle, action.unit, action.item, action.target),
} satisfies CommandMakers

/** The type names of the actions that are commands in a grid battle (the keys of the table above). applyAction sends every one of them to battleCommandOf. */
export type BattleActionType = keyof typeof COMMAND_MAKERS

/** The same type names as a list, for code that needs to look through them. */
export const BATTLE_ACTION_TYPES = Object.keys(COMMAND_MAKERS) as BattleActionType[]

/** The actions that are commands in a grid battle. */
export type BattleAction = ActionOfType<BattleActionType>

/** True when the action is a command in a grid battle (one of BATTLE_ACTION_TYPES). */
export const isBattleAction = (action: Action): action is BattleAction => {
  // Object.hasOwn, not `in`: so a type like "toString" (which every object has) never counts.
  return Object.hasOwn(COMMAND_MAKERS, action.type)
}

/** The battle command an action stands for, or null if the action isn't a battle command. */
export const battleCommandOf = (action: Action): BattleCommand | null => {
  if (!isBattleAction(action)) return null
  // TypeScript can't see that the table's entry for this action's type takes this very action,
  // so it's told: each entry was checked against its own action type where the table is written.
  const makeCommand = COMMAND_MAKERS[action.type] as (action: BattleAction) => BattleCommand
  return makeCommand(action)
}
