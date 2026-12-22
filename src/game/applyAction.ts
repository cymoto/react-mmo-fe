/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * Rules here never touch React, timers, Math.random or the real clock.
 * The time always comes in on the action ("now"), so the same action
 * always gives the same result. That keeps the rules easy to test and
 * lets a server run them later.
 */
import type {
  Action,
  DismissAdventurerAction,
  BuyBuildingAction,
  HireRecruitAction,
  ResumeAction,
  TickAction,
} from './actions'
import { findAdventurer, withoutAdventurer } from './adventurers'
import { buyGear, equipGear, returnAllGear, unequipGear } from './armory'
import { answerParry, attackUnit, cancelMove, castSpell, castSpellAt, endTurn, moveUnit, waitUnit } from './battle/playerTurn'
import { runBattleCommand } from './battleStop'
import { nextBuildingCost } from './buildings'
import type { GameState } from './gameState'
import { copperPerSecond } from './income'
import { isRosterFull, recruitPrice, refreshInnIfDue } from './inn'
import { fillQuestBoard } from './questBoard'
import { continueQuest, isOnQuest, pickChoice, startQuest } from './questRun'
import { learnSpell } from './spellbook'
import { buyAttributePoint, chooseDeity, respec, spendAttributePoint } from './temple'

const MILLISECONDS_PER_SECOND = 1000

/** Away earnings stop counting after this long, so leaving for a week isn't worth a week. */
export const MAX_AWAY_SECONDS = 8 * 60 * 60

/** Returns the state after the action. The state passed in is never changed. */
export function applyAction(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'tick':
      return fillQuestBoard(refreshInnIfDue(payIncome(state, action), action.now))
    case 'resume':
      return fillQuestBoard(refreshInnIfDue(payAwayEarnings(state, action), action.now))
    case 'buyBuilding':
      return buyBuilding(state, action)
    case 'dismissAwayEarnings':
      return { ...state, awayEarnings: null }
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
    case 'waitUnit':
      return runBattleCommand(state, action.quest, (battle, dice) => waitUnit(battle, action.unit, dice))
    case 'endTurn':
      return runBattleCommand(state, action.quest, (battle, dice) => endTurn(battle, dice))
    case 'answerParry':
      return runBattleCommand(state, action.quest, (battle, dice) => answerParry(battle, Array.isArray(action.keys) ? action.keys : [], dice))
  }
}

/** Pays income for every whole second since the last tick, and keeps the leftover part of a second. */
function payIncome(state: GameState, action: TickAction): GameState {
  const elapsed = action.now - state.lastTickAt

  // The device clock went backwards (for example the time zone or clock was changed).
  // Pay nothing and start counting again from the new time.
  if (elapsed < 0) {
    return { ...state, lastTickAt: action.now }
  }

  const wholeSeconds = Math.floor(elapsed / MILLISECONDS_PER_SECOND)
  return {
    ...state,
    copper: state.copper + wholeSeconds * copperPerSecond(state),
    // Move the clock forward only by the seconds we paid for,
    // so a leftover half second still counts on the next tick.
    lastTickAt: state.lastTickAt + wholeSeconds * MILLISECONDS_PER_SECOND,
  }
}

/**
 * The game was opened again. Pay for the time it was closed, up to 8 hours,
 * remember what was paid so Home can show it, and start counting from now.
 */
function payAwayEarnings(state: GameState, action: ResumeAction): GameState {
  const secondsAway = paidSecondsAway(state.lastTickAt, action.now)
  const earned = secondsAway * copperPerSecond(state)
  return {
    ...state,
    copper: state.copper + earned,
    lastTickAt: action.now,
    awayEarnings: earned > 0 ? { copper: earned, seconds: secondsAway } : null,
  }
}

/** Whole seconds between two moments, never below 0 (clock went back) or above the 8-hour cap. */
function paidSecondsAway(from: number, to: number): number {
  const wholeSeconds = Math.floor((to - from) / MILLISECONDS_PER_SECOND)
  return Math.min(Math.max(wholeSeconds, 0), MAX_AWAY_SECONDS)
}

/** Buys one building if the player has enough copper. Otherwise nothing changes. */
function buyBuilding(state: GameState, action: BuyBuildingAction): GameState {
  const cost = nextBuildingCost(state, action.building)
  if (state.copper < cost) {
    return state
  }
  return {
    ...state,
    copper: state.copper - cost,
    buildings: { ...state.buildings, [action.building]: state.buildings[action.building] + 1 },
  }
}

/**
 * Hires a recruit from the inn: they leave the inn's list and join the roster.
 * Nothing changes if they aren't on the list, the roster is full, or the player can't pay.
 */
function hireRecruit(state: GameState, action: HireRecruitAction): GameState {
  const recruit = findAdventurer(state.recruits, action.recruit)
  if (!recruit || isRosterFull(state)) {
    return state
  }
  const price = recruitPrice(recruit)
  if (state.copper < price) {
    return state
  }
  return {
    ...state,
    copper: state.copper - price,
    adventurers: [...state.adventurers, recruit],
    recruits: withoutAdventurer(state.recruits, recruit.id),
  }
}

/**
 * Lets an adventurer go: their gear goes back to the stash, then they leave the roster.
 * Nobody can be let go while they're away on a quest.
 */
function dismissAdventurer(state: GameState, action: DismissAdventurerAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || isOnQuest(state, adventurer.id)) return state
  const withGearBack = returnAllGear(state, adventurer)
  return { ...withGearBack, adventurers: withoutAdventurer(withGearBack.adventurers, adventurer.id) }
}
