/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * This file only sends each action to the rule for it; the rules themselves
 * live in their feature folders (economy, heroes, gear, map, quests, battle, mail).
 *
 * Rules here never touch React, timers, Math.random or the real clock.
 * The time always comes in on the action ("now"), so the same action
 * always gives the same result. That keeps the rules easy to test and
 * lets a server run them later.
 */
import type { Action, ResumeAction, TickAction } from './actions'
import type { GameState } from './gameState'
import { addTestResources } from './testResources'
import { MAX_AWAY_SECONDS } from '../config/map'
import { answerParry, attackUnit, cancelMove, castSpell, castSpellAt, endTurn, moveUnit, switchWeapon, waitUnit } from '../battle/playerTurn'
import { payAwayEarnings, payIncome } from '../economy/timePassing'
import { buyGear, equipGear, unequipGear } from '../gear/armory'
import { dismissAdventurer, hireRecruit, refreshInnIfDue } from '../heroes/inn'
import { learnSpell } from '../heroes/spellbook'
import { buyAttributePoint, chooseDeity, respec, spendAttributePoint } from '../heroes/temple'
import { buyBuilding, nameKingdom, setStockpile } from '../map/mapActions'
import { advanceWorld } from '../map/worldClock'
import { runBattleCommand } from '../quests/battleStop'
import { fillQuestBoard } from '../quests/questBoard'
import { continueQuest, pickChoice, startQuest } from '../quests/questRun'
import { markAllRead } from '../mail/inbox'
import { advanceMail } from '../mail/mailClock'
import { acceptTrade, denyTrade } from '../mail/tradeOffers'

// Away earnings stop counting after this long. The number lives in src/config/map.ts.
export { MAX_AWAY_SECONDS }

/** Returns the state after the action. The state passed in is never changed. */
export function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    // Time passing (economy/timePassing.ts)
    case 'tick':
      return afterTick(state, action)
    case 'resume':
      return afterResume(state, action)
    case 'dismissAwayEarnings':
      return { ...state, awayEarnings: null }
    // The world map (map/mapActions.ts)
    case 'buyBuilding':
      return buyBuilding(state, action)
    case 'nameKingdom':
      return nameKingdom(state, action)
    case 'setStockpile':
      return setStockpile(state, action)
    // The temporary test button (testResources.ts)
    case 'addTestResources':
      return addTestResources(state)
    // The inn (heroes/inn.ts)
    case 'hireRecruit':
      return hireRecruit(state, action)
    case 'dismissAdventurer':
      return dismissAdventurer(state, action)
    // The armory (gear/armory.ts)
    case 'buyGear':
      return buyGear(state, action)
    case 'equipGear':
      return equipGear(state, action)
    case 'unequipGear':
      return unequipGear(state, action)
    // The temple and barracks (heroes/temple.ts), and learning spells (heroes/spellbook.ts)
    case 'buyAttributePoint':
      return buyAttributePoint(state, action)
    case 'spendAttributePoint':
      return spendAttributePoint(state, action)
    case 'chooseDeity':
      return chooseDeity(state, action)
    case 'respec':
      return respec(state, action)
    case 'learnSpell':
      return learnSpell(state, action)
    // Quests (quests/questRun.ts)
    case 'startQuest':
      return startQuest(state, action)
    case 'pickChoice':
      return pickChoice(state, action)
    case 'continueQuest':
      return continueQuest(state, action)
    case 'dismissQuestResult':
      return { ...state, questResult: null }
    // Grid battles: every battle command goes the same way (see applyBattleAction below)
    case 'moveUnit':
    case 'cancelMove':
    case 'attackUnit':
    case 'castSpell':
    case 'castSpellAt':
    case 'switchWeapon':
    case 'waitUnit':
    case 'endTurn':
    case 'answerParry':
      return applyBattleAction(state, action)
    // Mail (mail/tradeOffers.ts and mail/inbox.ts)
    case 'acceptTrade':
      return acceptTrade(state, action)
    case 'denyTrade':
      return denyTrade(state, action)
    case 'markMailRead':
      return { ...state, mail: markAllRead(state.mail) }
  }
}

/**
 * A tick (about once a second while the game is open): pay the kingdom's
 * income, move the world map on (convoys, raids), then let the town and the
 * mail catch up. The order matters, since each step rolls the seeded dice.
 */
function afterTick(state: GameState, action: TickAction): GameState {
  const paid = payIncome(state, action)
  const worldMovedOn = advanceWorld(paid, action.now)
  return catchUpTownAndMail(worldMovedOn, action.now)
}

/**
 * The game was opened again: pay for the time away (payAwayEarnings also
 * moves the world map on, up to 8 hours), then let the town and the mail catch up.
 */
function afterResume(state: GameState, action: ResumeAction): GameState {
  const paid = payAwayEarnings(state, action)
  return catchUpTownAndMail(paid, action.now)
}

/** After time passes: the inn rolls new recruits if due, the quest board fills its empty spots, and new mail arrives. */
function catchUpTownAndMail(state: GameState, now: number): GameState {
  const innRefreshed = refreshInnIfDue(state, now)
  const boardFilled = fillQuestBoard(innRefreshed)
  return advanceMail(boardFilled, now)
}

/** The actions that are commands in a grid battle. */
type BattleAction = Extract<
  Action,
  { type: 'moveUnit' | 'cancelMove' | 'attackUnit' | 'castSpell' | 'castSpellAt' | 'switchWeapon' | 'waitUnit' | 'endTurn' | 'answerParry' }
>

/**
 * A command in the grid battle of the quest under way. runBattleCommand
 * (quests/battleStop.ts) finds the quest's battle, hands it and the seeded
 * dice to the command (battle/playerTurn.ts), and puts the result back.
 */
function applyBattleAction(state: GameState, action: BattleAction): GameState {
  switch (action.type) {
    case 'moveUnit':
      return runBattleCommand(state, action.quest, (battle) => moveUnit(battle, action.unit, action.to))
    case 'cancelMove':
      return runBattleCommand(state, action.quest, (battle) => cancelMove(battle, action.unit))
    case 'attackUnit':
      return runBattleCommand(state, action.quest, (battle, dice) => attackUnit(battle, action.unit, action.target, dice, action.aim))
    case 'castSpell':
      return runBattleCommand(state, action.quest, (battle, dice) => castSpell(battle, action.unit, action.spell, action.target, dice, action.attempt))
    case 'castSpellAt':
      return runBattleCommand(state, action.quest, (battle, dice) => castSpellAt(battle, action.unit, action.spell, action.at, dice, action.attempt))
    case 'switchWeapon':
      return runBattleCommand(state, action.quest, (battle) => switchWeapon(battle, action.unit))
    case 'waitUnit':
      return runBattleCommand(state, action.quest, (battle, dice) => waitUnit(battle, action.unit, dice))
    case 'endTurn':
      return runBattleCommand(state, action.quest, (battle, dice) => endTurn(battle, dice))
    case 'answerParry':
      // The keys come from outside the rules (the screen now, the network later), so anything but a list counts as no keys.
      return runBattleCommand(state, action.quest, (battle, dice) => answerParry(battle, Array.isArray(action.keys) ? action.keys : [], dice))
  }
}
