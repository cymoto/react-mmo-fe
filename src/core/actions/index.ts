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
 * Each kind of action has its own file in this folder (timeActions.ts,
 * worldMapActions.ts, battleActions.ts...). This file (index.ts, the one
 * TypeScript opens for `import ... from '../../core/actions'`) gathers them into
 * one Action type.
 *
 * A new action needs three things: an interface in the file for its kind, a
 * line in the Action list at the bottom, and a rule in the rule book (core/ruleBook.ts) (a battle command
 * goes in BATTLE_ACTION_TYPES and battleCommandOf in battleCommands.ts instead).
 */
import type { AnswerParryAction, AttackUnitAction, BodyguardAction, CancelMoveAction, CastSpellAction, CastSpellAtAction, DashAction, EndTurnAction, GiveUpBattleAction, UseFaeTalentAction, MoveUnitAction, ShootPistolAction, UseItemAction, WaitUnitAction } from './battleActions'
import type { BuyAmuletAction, BuyGearAction, EquipAmuletAction, EquipGearAction, SetAmuletPointsAction, UnequipAmuletAction, UnequipGearAction } from './gearActions'
import type { BuyAttributePointAction, ChooseDeityAction, CreateCharacterAction, DismissAdventurerAction, HireRecruitAction, LearnSpellAction, RespecAction, SpendAttributePointAction, UnlockSpellAction } from './heroActions'
import type { AddTestResourcesAction, DismissAwayEarningsAction } from './homeActions'
import type { BuyItemAction, GiveItemAction, TakeItemAction } from './itemActions'
import type { DismissGiftNoteAction, ReceiveGiftsAction } from './giftActions'
import type { AcceptTradeAction, DenyTradeAction, MarkMailReadAction } from './mailActions'
import type { AidSeaCommandAction, ContinueQuestAction, DismissQuestResultAction, PickChoiceAction, SendScoutingPartyAction, StartExpeditionAction, StartQuestAction } from './questActions'
import type { ResumeAction, TickAction } from './timeActions'
import type { AdvanceUniqueQuestAction, StartUniqueQuestAction } from './uniqueHeroActions'
import type { UpgradeUniqueGearAction } from './uniqueGearActions'
import type {
  AssignCaptainAction,
  BuildPortBuildingAction,
  BuildWallCannonAction,
  CrewShipAction,
  DismissNavalFightResultAction,
  HirePortCrewAction,
  NavalFightCommandAction,
  OrderShipAction,
  ShipStockpileHomeAction,
  StartNavalFightAction,
  StartTradeTripAction,
} from './portActions'
import type { BuyBuildingAction, BuyTroopAction, DismissFightResultAction, NameKingdomAction, SetEscortAction, SetStockpileAction, StartFightAction, UpgradeGarrisonAction } from './worldMapActions'

export type * from './battleActions'
export type * from './gearActions'
export type * from './giftActions'
export type * from './heroActions'
export type * from './homeActions'
export type * from './itemActions'
export type * from './mailActions'
export type * from './portActions'
export type * from './questActions'
export type * from './timeActions'
export type * from './uniqueHeroActions'
export type * from './uniqueGearActions'
export type * from './worldMapActions'

/** The id used for the one player in single player. Multiplayer gives each player their own. */
export const LOCAL_PLAYER = 'local'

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
  | CreateCharacterAction
  | HireRecruitAction
  | DismissAdventurerAction
  | BuyGearAction
  | EquipGearAction
  | UnequipGearAction
  | BuyAmuletAction
  | EquipAmuletAction
  | SetAmuletPointsAction
  | UnequipAmuletAction
  | UpgradeUniqueGearAction
  | BuyItemAction
  | GiveItemAction
  | TakeItemAction
  | BuyAttributePointAction
  | SpendAttributePointAction
  | ChooseDeityAction
  | RespecAction
  | LearnSpellAction
  | UnlockSpellAction
  | StartQuestAction
  | StartExpeditionAction
  | SendScoutingPartyAction
  | PickChoiceAction
  | ContinueQuestAction
  | DismissQuestResultAction
  | AidSeaCommandAction
  | StartUniqueQuestAction
  | AdvanceUniqueQuestAction
  | MoveUnitAction
  | CancelMoveAction
  | AttackUnitAction
  | ShootPistolAction
  | DashAction
  | UseFaeTalentAction
  | BodyguardAction
  | CastSpellAction
  | CastSpellAtAction
  | WaitUnitAction
  | EndTurnAction
  | GiveUpBattleAction
  | AnswerParryAction
  | UseItemAction
  | AcceptTradeAction
  | DenyTradeAction
  | MarkMailReadAction
  | BuildPortBuildingAction
  | BuildWallCannonAction
  | OrderShipAction
  | HirePortCrewAction
  | CrewShipAction
  | AssignCaptainAction
  | StartTradeTripAction
  | ShipStockpileHomeAction
  | StartNavalFightAction
  | NavalFightCommandAction
  | DismissNavalFightResultAction
  | ReceiveGiftsAction
  | DismissGiftNoteAction
