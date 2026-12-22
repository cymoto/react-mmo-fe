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
import type { Action } from './actions'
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
    case 'tick':
      return advanceMail(fillQuestBoard(refreshInnIfDue(advanceWorld(payIncome(state, action), action.now), action.now)), action.now)
    case 'resume':
      return advanceMail(fillQuestBoard(refreshInnIfDue(payAwayEarnings(state, action), action.now)), action.now)
    // The world map (map/mapActions.ts)
    case 'buyBuilding':
      return buyBuilding(state, action)
    case 'nameKingdom':
      return nameKingdom(state, action)
    case 'setStockpile':
      return setStockpile(state, action)
    case 'dismissAwayEarnings':
      return { ...state, awayEarnings: null }
    // The temporary test button (testResources.ts)
    case 'addTestResources':
      return addTestResources(state)
    case 'hireRecruit':
      return hireRecruit(state, action)
    case 'dismissAdventurer':
      return dismissAdventurer(state, action)
    // The armory (armory.ts)
    case 'buyGear':
      return buyGear(state, action)
    case 'equipGear':
      return equipGear(state, action)
    case 'unequipGear':
      return unequipGear(state, action)
    // The temple (temple.ts)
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
    // Quests (questRun.ts)
    case 'startQuest':
      return startQuest(state, action)
    case 'pickChoice':
      return pickChoice(state, action)
    case 'continueQuest':
      return continueQuest(state, action)
    case 'dismissQuestResult':
      return { ...state, questResult: null }
    // Grid battles (battle/playerTurn.ts, run on the quest's battle by battleStop.ts)
    case 'moveUnit':
      return runBattleCommand(state, action.quest, (battle) => moveUnit(battle, action.unit, action.to))
    case 'cancelMove':
      return runBattleCommand(state, action.quest, (battle) => cancelMove(battle, action.unit))
    case 'attackUnit':
      return runBattleCommand(state, action.quest, (battle, dice) => attackUnit(battle, action.unit, action.target, dice))
    case 'castSpell':
      return runBattleCommand(state, action.quest, (battle, dice) => castSpell(battle, action.unit, action.spell, action.target, dice))
    case 'castSpellAt':
      return runBattleCommand(state, action.quest, (battle, dice) => castSpellAt(battle, action.unit, action.spell, action.at, dice))
    case 'switchWeapon':
      return runBattleCommand(state, action.quest, (battle) => switchWeapon(battle, action.unit))
    case 'waitUnit':
      return runBattleCommand(state, action.quest, (battle, dice) => waitUnit(battle, action.unit, dice))
    case 'endTurn':
      return runBattleCommand(state, action.quest, (battle, dice) => endTurn(battle, dice))
    case 'answerParry':
      return runBattleCommand(state, action.quest, (battle, dice) => answerParry(battle, Array.isArray(action.keys) ? action.keys : [], dice))
    // Mail (mail/tradeOffers.ts and mail/inbox.ts)
    case 'acceptTrade':
      return acceptTrade(state, action)
    case 'denyTrade':
      return denyTrade(state, action)
    case 'markMailRead':
      return { ...state, mail: markAllRead(state.mail) }
  }
}
