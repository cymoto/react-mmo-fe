/**
 * The rules of the game in one place: applyAction(state, action) returns a new state.
 *
 * This file only sends each action to the rule for it (the rule book below); the rules themselves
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
import { battleCommandOf, isBattleAction, type BattleAction, type BattleCommand } from './battleCommands'
import { payAwayEarnings, payIncome } from '../economy/timePassing'
import { dismissGiftNote, receiveGifts } from '../economy/gifts'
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
  // Grid battle commands all go the same way (see applyBattleAction below).
  if (isBattleAction(action)) return applyBattleAction(state, action)
  const rule = ruleFor(action)
  // An action this version doesn't know (like the old switchWeapon, from before everyone had one weapon) changes nothing.
  return rule ? rule(state, action) : state
}

// ---------------------------------------------------------------------------
// The rule book: which rule each action goes to
// ---------------------------------------------------------------------------

/** A rule: takes the state and one kind of action, gives back the state after it. */
type Rule<A extends Action> = (state: GameState, action: A) => GameState

/** Every action that isn't a grid battle command (those go to applyBattleAction). */
type OtherAction = Exclude<Action, BattleAction>

/**
 * One rule for every other action type. TypeScript checks the list is whole:
 * a new action with no rule here won't build (so it can't quietly change nothing).
 */
type RuleBook = { [T in OtherAction['type']]: Rule<Extract<OtherAction, { type: T }>> }

/** Time passing (economy/timePassing.ts and the steps below). */
const TIME_RULES = {
  tick: afterTick,
  resume: afterResume,
  dismissAwayEarnings: (state) => ({ ...state, awayEarnings: null }),
  // The temporary test button (testResources.ts).
  addTestResources: (state) => addTestResources(state),
} satisfies Partial<RuleBook>

/** The world map (map/mapActions.ts), garrisons and their troops (map/garrison/garrisonActions.ts), and their fights (map/raids/fightBattles.ts). */
const MAP_RULES = {
  buyBuilding,
  nameKingdom,
  setStockpile,
  buyTroop,
  upgradeGarrison,
  setEscort,
  startFight,
  dismissFightResult: (state) => ({ ...state, fightResult: null }),
} satisfies Partial<RuleBook>

/** Your own character (heroes/playerCharacter.ts), the inn (heroes/inn.ts), the temple and barracks (heroes/temple.ts), and spells (heroes/spellbook.ts). */
const HERO_RULES = {
  createCharacter,
  hireRecruit,
  dismissAdventurer,
  buyAttributePoint,
  spendAttributePoint,
  chooseDeity,
  respec,
  learnSpell,
} satisfies Partial<RuleBook>

/** The armory (gear/armory.ts) and amulets (gear/amuletShop.ts). */
const GEAR_RULES = {
  buyGear,
  equipGear,
  unequipGear,
  buyAmulet,
  equipAmulet,
  setAmuletPoints,
  unequipAmulet,
} satisfies Partial<RuleBook>

/** Quests (quests/questRun.ts). */
const QUEST_RULES = {
  startQuest,
  pickChoice,
  continueQuest,
  dismissQuestResult: (state) => ({ ...state, questResult: null }),
} satisfies Partial<RuleBook>

/** Mail (mail/tradeOffers.ts and mail/inbox.ts). */
const MAIL_RULES = {
  acceptTrade,
  denyTrade,
  markMailRead: (state) => ({ ...state, mail: markAllRead(state.mail) }),
} satisfies Partial<RuleBook>

/** The port town (port/portActions.ts, port/captains.ts) and its naval fights (port/navalFightBattles.ts). */
const PORT_RULES = {
  buildPortBuilding,
  buildWallCannon: (state) => buildWallCannon(state),
  orderShip,
  hirePortCrew,
  crewShip,
  assignCaptain,
  startTradeTrip,
  shipStockpileHome: (state) => shipStockpileHome(state),
  startNavalFight,
  navalFightCommand,
  dismissNavalFightResult: (state) => ({ ...state, port: { ...state.port, fightResult: null } }),
} satisfies Partial<RuleBook>

/** Money the admin gave the player, picked up by the online sync (economy/gifts.ts). */
const GIFT_RULES = {
  receiveGifts,
  dismissGiftNote,
} satisfies Partial<RuleBook>

/** The whole rule book, every feature's rules together. */
const RULES: RuleBook = { ...TIME_RULES, ...MAP_RULES, ...HERO_RULES, ...GEAR_RULES, ...QUEST_RULES, ...MAIL_RULES, ...PORT_RULES, ...GIFT_RULES }

/** The rule for this action, or undefined for an action type this version doesn't know. */
function ruleFor(action: OtherAction): Rule<OtherAction> | undefined {
  // Object.hasOwn so a saved or sent type like "toString" doesn't find a built-in object function.
  if (!Object.hasOwn(RULES, action.type)) return undefined
  // TypeScript can't see that the rule found by action.type takes that very action, so it's told here.
  return RULES[action.type] as Rule<OtherAction>
}

// ---------------------------------------------------------------------------
// The steps behind the rules above
// ---------------------------------------------------------------------------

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
