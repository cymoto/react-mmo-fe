/**
 * The rule book: which rule each action goes to (every action but the grid battle
 * commands, which applyAction.ts sends to the battle they name).
 *
 * The rules themselves live in their feature folders (economy, heroes, gear, items, map,
 * port, quests, mail); this file only lists them, one small list per feature.
 */
import type { Action } from './actions'
import type { GameState } from './gameState'
import type { BattleAction } from './battleCommands'
import { addTestResources } from './testResources'
import { afterResume, afterTick } from './timeSteps'
import { dismissGiftNote, receiveGifts } from '../economy/gifts'
import { buyGear, equipGear, unequipGear } from '../gear/armory'
import { buyAmulet, equipAmulet, setAmuletPoints, unequipAmulet } from '../gear/amuletShop'
import { upgradeUniqueGear } from '../uniqueHeroes/uniqueGearUpgrade'
import { dismissAdventurer, hireRecruit } from '../heroes/inn'
import { buyItem } from '../items/bazaar'
import { giveItem, takeItem } from '../items/inventory'
import { learnSpell } from '../heroes/spellbook'
import { unlockSpell } from '../spellTrees/spellTrees'
import { createCharacter } from '../heroes/playerCharacter'
import { buyAttributePoint, chooseDeity, respec, spendAttributePoint } from '../heroes/temple'
import { buyBuilding, nameKingdom, setStockpile } from '../map/mapActions'
import { buyTroop, setEscort, upgradeGarrison } from '../map/garrison/garrisonActions'
import { onlyInOpenVillage, onlyWhilePortOpen } from '../map/lockedTownRules'
import { startFight } from '../map/raids/fightBattles'
import { continueQuest, pickChoice, startQuest } from '../quests/questRun'
import { markAllRead } from '../mail/inbox'
import { acceptTrade, denyTrade } from '../mail/tradeOffers'
import { buildPortBuilding, buildWallCannon, crewShip, hirePortCrew, orderShip } from '../port/portActions'
import { shipStockpileHome, startTradeTrip } from '../port/cargoActions'
import { navalFightCommand, startNavalFight } from '../port/raids/navalFightBattles'
import { assignCaptain } from '../port/captains'
import { runAidSeaCommand } from '../quests/aid/aidSea'
import { startExpedition } from '../quests/expeditions/expeditionStart'
import { sendScoutingParty } from '../quests/expeditions/scouting/scoutingSend'
import { startUniqueQuest } from '../uniqueHeroes/quests/uniqueQuestStart'
import { advanceUniqueQuest } from '../uniqueHeroes/quests/questScenes'

/** A rule: takes the state and one kind of action, gives back the state after it. */
export type Rule<A extends Action> = (state: GameState, action: A) => GameState

/** Every action that isn't a grid battle command (those go to applyBattleAction in applyAction.ts). */
export type OtherAction = Exclude<Action, BattleAction>

/**
 * One rule for every other action type. TypeScript checks the list is whole:
 * a new action with no rule here won't build (so it can't quietly change nothing).
 */
type RuleBook = { [T in OtherAction['type']]: Rule<Extract<OtherAction, { type: T }>> }

/** Time passing (the steps in timeSteps.ts). */
const TIME_RULES = {
  tick: afterTick,
  resume: afterResume,
  dismissAwayEarnings: (state) => ({ ...state, awayEarnings: null }),
  // The temporary test button (testResources.ts).
  addTestResources: (state) => addTestResources(state),
} satisfies Partial<RuleBook>

/** The world map (map/mapActions.ts), garrisons and their troops (map/garrison/garrisonActions.ts), and their fights (map/raids/fightBattles.ts). */
const MAP_RULES = {
  // A locked village (see map/townUnlocks.ts) refuses these (see map/lockedTownRules.ts).
  buyBuilding: onlyInOpenVillage(buyBuilding),
  nameKingdom,
  setStockpile: onlyInOpenVillage(setStockpile),
  buyTroop: onlyInOpenVillage(buyTroop),
  upgradeGarrison: onlyInOpenVillage(upgradeGarrison),
  setEscort: onlyInOpenVillage(setEscort),
  startFight,
  dismissFightResult: (state) => ({ ...state, fightResult: null }),
} satisfies Partial<RuleBook>

/**
 * Your own character (heroes/playerCharacter.ts), the inn (heroes/inn.ts), the temple and barracks (heroes/temple.ts),
 * spells (heroes/spellbook.ts) and the spell trees that unlock them (spellTrees/spellTrees.ts).
 */
const HERO_RULES = {
  createCharacter,
  hireRecruit,
  dismissAdventurer,
  buyAttributePoint,
  spendAttributePoint,
  chooseDeity,
  respec,
  learnSpell,
  unlockSpell,
} satisfies Partial<RuleBook>

/** The armory (gear/armory.ts), amulets (gear/amuletShop.ts) and a unique hero's own gear (uniqueHeroes/uniqueGearUpgrade.ts). */
const GEAR_RULES = {
  buyGear,
  equipGear,
  unequipGear,
  buyAmulet,
  equipAmulet,
  setAmuletPoints,
  unequipAmulet,
  upgradeUniqueGear,
} satisfies Partial<RuleBook>

/** Items: the Bazaar (items/bazaar.ts) and what heroes carry (items/inventory.ts). */
const ITEM_RULES = {
  buyItem,
  giveItem,
  takeItem,
} satisfies Partial<RuleBook>

/**
 * Quests (quests/questRun.ts), an aid quest's sea fights (quests/aid/aidSea.ts), expeditions (quests/expeditions/expeditionStart.ts)
 * and scouting parties sent on them (quests/expeditions/scouting/scoutingSend.ts).
 */
const QUEST_RULES = {
  startQuest,
  startExpedition,
  sendScoutingParty,
  pickChoice,
  continueQuest,
  aidSeaCommand: runAidSeaCommand,
  dismissQuestResult: (state) => ({ ...state, questResult: null }),
} satisfies Partial<RuleBook>

/** Unique heroes' quests: starting one (uniqueHeroes/quests/uniqueQuestStart.ts) and going from scene to scene (uniqueHeroes/quests/questScenes.ts). */
const UNIQUE_HERO_RULES = {
  startUniqueQuest,
  advanceUniqueQuest,
} satisfies Partial<RuleBook>

/** Mail (mail/tradeOffers.ts and mail/inbox.ts). */
const MAIL_RULES = {
  acceptTrade,
  denyTrade,
  markMailRead: (state) => ({ ...state, mail: markAllRead(state.mail) }),
} satisfies Partial<RuleBook>

/** The port town (port/portActions.ts, port/cargoActions.ts, port/captains.ts) and its naval fights (port/raids/navalFightBattles.ts). */
const PORT_RULES = {
  // Until the port town is open (see map/townUnlocks.ts) it refuses these (see map/lockedTownRules.ts).
  buildPortBuilding: onlyWhilePortOpen(buildPortBuilding),
  buildWallCannon: onlyWhilePortOpen((state) => buildWallCannon(state)),
  orderShip: onlyWhilePortOpen(orderShip),
  hirePortCrew: onlyWhilePortOpen(hirePortCrew),
  crewShip: onlyWhilePortOpen(crewShip),
  assignCaptain: onlyWhilePortOpen(assignCaptain),
  startTradeTrip: onlyWhilePortOpen(startTradeTrip),
  shipStockpileHome: onlyWhilePortOpen((state) => shipStockpileHome(state)),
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
const RULES: RuleBook = { ...TIME_RULES, ...MAP_RULES, ...HERO_RULES, ...GEAR_RULES, ...ITEM_RULES, ...QUEST_RULES, ...UNIQUE_HERO_RULES, ...MAIL_RULES, ...PORT_RULES, ...GIFT_RULES }

/** The rule for this action, or undefined for an action type this version doesn't know. */
export const ruleFor = (action: OtherAction): Rule<OtherAction> | undefined => {
  // Object.hasOwn so a saved or sent type like "toString" doesn't find a built-in object function.
  if (!Object.hasOwn(RULES, action.type)) return undefined
  // TypeScript can't see that the rule found by action.type takes that very action, so it's told here.
  return RULES[action.type] as Rule<OtherAction>
}
