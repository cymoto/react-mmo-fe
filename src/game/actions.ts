/**
 * Actions: every change to the game is described by a small plain object
 * like { type: 'tick', now: 1766282400000, player: 'local' }.
 *
 * Because actions are plain data, they could later be sent over the
 * network to a server that runs the same rules (multiplayer).
 */
import type { BuildingKind } from './buildings'
import type { GearSlot } from './gear'

/** The id used for the one player in single player. Multiplayer gives each player their own. */
export const LOCAL_PLAYER = 'local'

/** Time passes: pay income for the whole seconds since the last tick. */
export interface TickAction {
  type: 'tick'
  now: number
  player: string
}

/** The game was opened again after being closed: pay away earnings (up to 8 hours). */
export interface ResumeAction {
  type: 'resume'
  now: number
  player: string
}

/** Buy one building in the shop, if the player can afford it. */
export interface BuyBuildingAction {
  type: 'buyBuilding'
  building: BuildingKind
  player: string
}

/** The player has seen the "while you were away" message, so hide it. */
export interface DismissAwayEarningsAction {
  type: 'dismissAwayEarnings'
  player: string
}

/** Hire one of the inn's recruits, if there's a free roster slot and the player can afford them. */
export interface HireRecruitAction {
  type: 'hireRecruit'
  /** The recruit's id, like "a4". */
  recruit: string
  player: string
}

/** Let an adventurer go, freeing their roster slot. */
export interface DismissAdventurerAction {
  type: 'dismissAdventurer'
  /** The adventurer's id, like "a4". */
  adventurer: string
  player: string
}

/** Buy one item at the armory. It goes into the stash until someone equips it. */
export interface BuyGearAction {
  type: 'buyGear'
  /** The item's id from gear.ts, like "short-sword". */
  item: string
  player: string
}

/** Put an item from the stash on an adventurer. What they wore in that slot goes back to the stash. */
export interface EquipGearAction {
  type: 'equipGear'
  adventurer: string
  item: string
  player: string
}

/** Take an item off an adventurer and put it back in the stash. */
export interface UnequipGearAction {
  type: 'unequipGear'
  adventurer: string
  slot: GearSlot
  player: string
}

/** Pay the temple for one more attribute point for an adventurer. */
export interface BuyAttributePointAction {
  type: 'buyAttributePoint'
  adventurer: string
  player: string
}

/** Spend one attribute point to raise one of an adventurer's stats by 1. */
export interface SpendAttributePointAction {
  type: 'spendAttributePoint'
  adventurer: string
  /** The stat to raise, like "wisdom". */
  stat: string
  player: string
}

/** Pick (or switch) an adventurer's deity. Switching drops Faith to 0. */
export interface ChooseDeityAction {
  type: 'chooseDeity'
  adventurer: string
  /** The deity's id from deities.ts, like "sun". */
  deity: string
  player: string
}

/** Pay to put an adventurer's stats back to how they started, and get the added points back. */
export interface RespecAction {
  type: 'respec'
  adventurer: string
  player: string
}

/** Start a quest from the board with up to 4 hired adventurers. */
export interface StartQuestAction {
  type: 'startQuest'
  /** The quest's id from the board, like "q3". */
  offer: string
  /** The adventurers going, by id. The first one leads. */
  party: string[]
  player: string
}

/** Pick one of the choices at the current quest stop. */
export interface PickChoiceAction {
  type: 'pickChoice'
  quest: string
  /** Which choice, counting from 0 in the order they're shown. */
  choice: number
  player: string
}

/** After reading what happened, go on to the next stop (or home after the last). */
export interface ContinueQuestAction {
  type: 'continueQuest'
  quest: string
  player: string
}

/** The player has seen how the last quest went, so hide the message. */
export interface DismissQuestResultAction {
  type: 'dismissQuestResult'
  player: string
}

export type Action =
  | TickAction
  | ResumeAction
  | BuyBuildingAction
  | DismissAwayEarningsAction
  | HireRecruitAction
  | DismissAdventurerAction
  | BuyGearAction
  | EquipGearAction
  | UnequipGearAction
  | BuyAttributePointAction
  | SpendAttributePointAction
  | ChooseDeityAction
  | RespecAction
  | StartQuestAction
  | PickChoiceAction
  | ContinueQuestAction
  | DismissQuestResultAction
