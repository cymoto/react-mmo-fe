/**
 * Actions: every change to the game is described by a small plain object
 * like { type: 'tick', now: 1766282400000, player: 'local' }.
 *
 * Because actions are plain data, they could later be sent over the
 * network to a server that runs the same rules (multiplayer).
 *
 * Every action says which player sent it ("player"), and the ones that need
 * the time carry it ("now"), so the rules never have to ask the real clock.
 *
 * A new action needs three things: an interface here, a line in the Action
 * list at the bottom, and a case in applyAction.ts.
 */
import type { BuildingKind, ResourceKind } from '../map/resources'
import type { Tile } from '../battle/grid'
import type { AimAttempt } from '../battle/minigames/aimAttempt'
import type { StrikeAttempt } from '../battle/minigames/strikeAttempt'
import type { CastAttempt } from '../battle/minigames/castAttempt'
import type { EquipSlot } from '../gear/gear'
import type { TroopKind } from '../config/troops'

/** The id used for the one player in single player. Multiplayer gives each player their own. */
export const LOCAL_PLAYER = 'local'

// --- Time passing ---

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

// --- The world map ---

/** Buy one building in a village on the world map, if the player can afford it. */
export interface BuyBuildingAction {
  type: 'buyBuilding'
  /** The village's id, like "v2". */
  village: string
  building: BuildingKind
  player: string
}

/** Give the kingdom in the middle of the map its name. */
export interface NameKingdomAction {
  type: 'nameKingdom'
  name: string
  player: string
}

/** Set how much of one resource a village keeps when its convoy leaves. */
export interface SetStockpileAction {
  type: 'setStockpile'
  village: string
  resource: ResourceKind
  amount: number
  player: string
}

// --- Garrisons and their troops (map/garrisonActions.ts) ---

/** Hire one troop of a kind in a village's garrison (needs a garrison, room in it, and the copper). */
export interface BuyTroopAction {
  type: 'buyTroop'
  /** The village's id, like "v2". */
  village: string
  troop: TroopKind
  player: string
}

/** Raise a village's garrison by one level (more room for troops, fewer raids, tougher troops). */
export interface UpgradeGarrisonAction {
  type: 'upgradeGarrison'
  village: string
  player: string
}

/** Set how many of one kind of troop ride with each of the village's convoys (0 up to the garrison's cap). */
export interface SetEscortAction {
  type: 'setEscort'
  village: string
  troop: TroopKind
  count: number
  player: string
}

/** The player has seen how the last fight's battle ended, so the battle screen closes. */
export interface DismissFightResultAction {
  type: 'dismissFightResult'
  player: string
}

/** Start the battle of a fight waiting in the Mail (an ambushed convoy or an attacked village). Only one battle runs at a time. */
export interface StartFightAction {
  type: 'startFight'
  /** The fight's id, like "f2" (see map/fights.ts). */
  fight: string
  player: string
}

// --- Home ---

/** The player has seen the "while you were away" message, so hide it. */
export interface DismissAwayEarningsAction {
  type: 'dismissAwayEarnings'
  player: string
}

/** The temporary test button: add 100 gold and 100 of every supply (see testResources.ts). */
export interface AddTestResourcesAction {
  type: 'addTestResources'
  player: string
}

// --- The inn ---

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

// --- The armory and loadouts ---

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
  /** The slot to put it in. Left out, it goes in its own slot; naming any other slot is refused. */
  slot?: EquipSlot
  player: string
}

/** Take an item off an adventurer and put it back in the stash. */
export interface UnequipGearAction {
  type: 'unequipGear'
  adventurer: string
  slot: EquipSlot
  player: string
}

// --- The temple, barracks and spell schools ---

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

/** Pay the temple to teach an adventurer a spell or miracle. */
export interface LearnSpellAction {
  type: 'learnSpell'
  adventurer: string
  /** The spell's id from battle/spells.ts, like "heal". */
  spell: string
  player: string
}

// --- Quests ---

/** Start a quest from the board with up to MAX_PARTY (8, see config/quests.ts) hired adventurers. */
export interface StartQuestAction {
  type: 'startQuest'
  /** The quest's id from the board, like "q3". */
  offer: string
  /** The adventurers going, by id. */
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

// --- Grid battles ---
// Each of these acts on one battle: the quest's (give `quest`, the quest's id)
// or a garrison fight's (give `fight`, the fight's id, like "f2"; see map/fights.ts).
// When both are given, `fight` wins.

/** Which battle a battle command is for. */
export interface BattleTarget {
  /** The quest under way's id, like "q3", for the quest's battle. */
  quest?: string
  /** A fight's id, like "f2", for a garrison fight's battle. */
  fight?: string
}

/** Battle: walk an adventurer to a tile on the grid. */
export interface MoveUnitAction extends BattleTarget {
  type: 'moveUnit'
  /** The adventurer's id, like "a3". */
  unit: string
  to: Tile
  player: string
}

/** Battle: take back a move, as long as the adventurer hasn't acted yet. */
export interface CancelMoveAction extends BattleTarget {
  type: 'cancelMove'
  unit: string
  player: string
}

/** Battle: hit an enemy in reach. */
export interface AttackUnitAction extends BattleTarget {
  type: 'attackUnit'
  unit: string
  /** The enemy's id, like "e2" or "boss". */
  target: string
  /** How the aiming game went (ranged attacks only; see battle/aimAttempt.ts). Left out, it's a plain attack. */
  aim?: AimAttempt
  /** How the strike game went (melee attacks only; see battle/strikeAttempt.ts). Left out, it's a plain attack. */
  strike?: StrikeAttempt
  player: string
}

/** Battle: cast a spell or miracle on a target in range. */
export interface CastSpellAction extends BattleTarget {
  type: 'castSpell'
  unit: string
  /** The spell's id from battle/spells.ts, like "firebolt". */
  spell: string
  target: string
  /** How the casting game went (spells only; see battle/castAttempt.ts). Left out, it's a plain cast. */
  attempt?: CastAttempt
  player: string
}

/** Cast an aimed spell (Fireball, Lightning Bolt) at a tile on the grid instead of at one unit. */
export interface CastSpellAtAction extends BattleTarget {
  type: 'castSpellAt'
  unit: string
  spell: string
  /** For Fireball, the centre of the 3 x 3 square. For Lightning Bolt, any tile in the direction to shoot. */
  at: Tile
  /** How the casting game went (see battle/castAttempt.ts). Left out, it's a plain cast. */
  attempt?: CastAttempt
  player: string
}

/** Battle: the adventurer does nothing more this turn. */
export interface WaitUnitAction extends BattleTarget {
  type: 'waitUnit'
  unit: string
  player: string
}

/** Battle: end your turn, so the enemies take theirs. */
export interface EndTurnAction extends BattleTarget {
  type: 'endTurn'
  player: string
}

/** Battle: the answer to the parry arrow game, as the arrows pressed in order (like ["up", "left"]). */
export interface AnswerParryAction extends BattleTarget {
  type: 'answerParry'
  keys: string[]
  player: string
}

// --- Mail ---

/** Mail: accept another kingdom's trade offer (refused if you don't have what they want). */
export interface AcceptTradeAction {
  type: 'acceptTrade'
  /** The letter's id, like "m3". */
  letter: string
  player: string
}

/** Mail: turn down another kingdom's trade offer. The letter leaves the inbox. */
export interface DenyTradeAction {
  type: 'denyTrade'
  letter: string
  player: string
}

/** Mail: the player opened the inbox, so every letter counts as read. */
export interface MarkMailReadAction {
  type: 'markMailRead'
  player: string
}

/** Every action the rules understand. applyAction (applyAction.ts) handles each one. */
export type Action =
  | TickAction
  | AddTestResourcesAction
  | ResumeAction
  | BuyBuildingAction
  | NameKingdomAction
  | SetStockpileAction
  | BuyTroopAction
  | UpgradeGarrisonAction
  | SetEscortAction
  | StartFightAction
  | DismissFightResultAction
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
  | LearnSpellAction
  | StartQuestAction
  | PickChoiceAction
  | ContinueQuestAction
  | DismissQuestResultAction
  | MoveUnitAction
  | CancelMoveAction
  | AttackUnitAction
  | CastSpellAction
  | CastSpellAtAction
  | WaitUnitAction
  | EndTurnAction
  | AnswerParryAction
  | AcceptTradeAction
  | DenyTradeAction
  | MarkMailReadAction
