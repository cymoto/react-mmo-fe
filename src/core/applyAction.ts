/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * This file only sends each action to the rule for it; the rules themselves
 * live in their feature folders (economy, heroes, gear, map, port, quests, battle, mail).
 *
 * Rules here never touch React, timers, Math.random or the real clock.
 * The time always comes in on the action ("now"), so the same action
 * always gives the same result. That keeps the rules easy to test and
 * lets a server run them later.
 */
import type { Action, BattleTarget, ResumeAction, TickAction } from './actions'
import type { GameState } from './gameState'
import { addTestResources } from './testResources'
import { battleCommandOf, type BattleAction, type BattleCommand } from './battleCommands'
import { payAwayEarnings, payIncome } from '../economy/timePassing'
import { buyGear, equipGear, unequipGear } from '../gear/armory'
import { buyAmulet, equipAmulet, setAmuletPoints, unequipAmulet } from '../gear/amuletShop'
import { dismissAdventurer, hireRecruit, refreshInnIfDue } from '../heroes/inn'
import { learnSpell } from '../heroes/spellbook'
import { createCharacter } from '../heroes/playerCharacter'
import { buyAttributePoint, chooseDeity, respec, spendAttributePoint } from '../heroes/temple'
import { buyBuilding, nameKingdom, setStockpile } from '../map/mapActions'
import { buyTroop, setEscort, upgradeGarrison } from '../map/garrison/garrisonActions'
import { runFightCommand, startFight } from '../map/raids/fightBattles'
import { advanceWorldPayingUpkeep } from '../economy/upkeep'
import { runBattleCommand } from '../quests/battleStop'
import { fillQuestBoard } from '../quests/questBoard'
import { continueQuest, pickChoice, startQuest } from '../quests/questRun'
import { markAllRead } from '../mail/inbox'
import { advanceMail } from '../mail/mailClock'
import { acceptTrade, denyTrade } from '../mail/tradeOffers'
import { buildPortBuilding, buildWallCannon, crewShip, hirePortCrew, orderShip, shipStockpileHome, startTradeTrip } from '../port/portActions'
import { boardingFightCommand, navalFightCommand, startNavalFight } from '../port/navalFightBattles'
import { assignCaptain } from '../port/captains'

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
    // Garrisons and their troops (map/garrison/garrisonActions.ts), and their fights (map/raids/fightBattles.ts)
    case 'buyTroop':
      return buyTroop(state, action)
    case 'upgradeGarrison':
      return upgradeGarrison(state, action)
    case 'setEscort':
      return setEscort(state, action)
    case 'startFight':
      return startFight(state, action)
    case 'dismissFightResult':
      return { ...state, fightResult: null }
    // The temporary test button (testResources.ts)
    case 'addTestResources':
      return addTestResources(state)
    // Your own character (heroes/playerCharacter.ts)
    case 'createCharacter':
      return createCharacter(state, action)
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
    // Amulets (gear/amuletShop.ts)
    case 'buyAmulet':
      return buyAmulet(state, action)
    case 'equipAmulet':
      return equipAmulet(state, action)
    case 'setAmuletPoints':
      return setAmuletPoints(state, action)
    case 'unequipAmulet':
      return unequipAmulet(state, action)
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
    case 'waitUnit':
    case 'endTurn':
    case 'answerParry':
    case 'usePotion':
      return applyBattleAction(state, action)
    // Mail (mail/tradeOffers.ts and mail/inbox.ts)
    case 'acceptTrade':
      return acceptTrade(state, action)
    case 'denyTrade':
      return denyTrade(state, action)
    case 'markMailRead':
      return { ...state, mail: markAllRead(state.mail) }
    // The port town (port/portActions.ts) and its naval fights (port/navalFightBattles.ts)
    case 'buildPortBuilding':
      return buildPortBuilding(state, action)
    case 'buildWallCannon':
      return buildWallCannon(state)
    case 'orderShip':
      return orderShip(state, action)
    case 'hirePortCrew':
      return hirePortCrew(state, action)
    case 'crewShip':
      return crewShip(state, action)
    case 'assignCaptain':
      return assignCaptain(state, action)
    case 'startTradeTrip':
      return startTradeTrip(state, action)
    case 'shipStockpileHome':
      return shipStockpileHome(state)
    case 'startNavalFight':
      return startNavalFight(state, action)
    case 'navalFightCommand':
      return navalFightCommand(state, action)
    case 'dismissNavalFightResult':
      return { ...state, port: { ...state.port, fightResult: null } }
    // An action this version doesn't know (like the old switchWeapon, from before everyone had one weapon) changes nothing.
    default:
      return state
  }
}

/**
 * A tick (about once a second while the game is open): pay the kingdom's
 * income, move the world map on (convoys, raids) and pay the troops' upkeep,
 * then let the town and the mail catch up. The order matters, since each step rolls the seeded dice.
 */
function afterTick(state: GameState, action: TickAction): GameState {
  const paid = payIncome(state, action)
  const worldMovedOn = advanceWorldPayingUpkeep(paid, action.now)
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

/**
 * A command in a grid battle: the quest's battle, a garrison fight's
 * battle when the action names a fight, or the fight on deck in a naval fight's
 * sea battle when it names a boarding. Either way the battle and its
 * seeded dice are handed to the command (see core/battleCommands.ts), and the
 * result is put back (see runBattleCommand in quests/battleStop.ts and
 * runFightCommand in map/raids/fightBattles.ts).
 */
function applyBattleAction(state: GameState, action: BattleAction): GameState {
  const command = battleCommandOf(action)
  return command ? runOnTarget(state, action, command) : state
}

/**
 * Runs the command on a naval fight's boarding battle if the action names one, else on a garrison
 * fight's battle if it names a fight (a string), otherwise on the quest's.
 */
function runOnTarget(state: GameState, target: BattleTarget, command: BattleCommand): GameState {
  if (typeof target.boarding === 'string') return boardingFightCommand(state, target.boarding, command)
  if (typeof target.fight === 'string') return runFightCommand(state, target.fight, command)
  return runBattleCommand(state, String(target.quest ?? ''), command)
}
