/**
 * Actions on quests: starting one, picking choices, going on, closing the
 * result, and the orders in an aid quest's sea fight.
 */
import type { NavalCommand } from '../../naval/commands'
import type { ResourceKind } from '../../map/resources'
import type { ResourceAmounts } from '../../quests/expeditions/scouting/scoutingTypes'

/**
 * Start a quest from the board with up to MAX_PARTY (8, see config/quests.ts) hired adventurers.
 * Your own character always goes too, on top of them (see quests/questStart.ts), so the party can be empty.
 */
export interface StartQuestAction {
  type: 'startQuest'
  /** The quest's id from the board, like "q3". */
  offer: string
  /** The adventurers picked to go, by id (your own character goes whether or not they're in it). */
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

/** One of the player's orders in an aid quest's sea fight (sail, fire, board, end turn...; see quests/aid/aidSea.ts). */
export interface AidSeaCommandAction {
  type: 'aidSeaCommand'
  /** The aid quest under way's id, like "aid2". */
  quest: string
  command: NavalCommand
  player: string
}

/**
 * Start an expedition from the Expeditions board: the card for this resource, with up to MAX_PARTY
 * hired adventurers and at least one. Your own character goes only if they're in the party
 * (see quests/expeditions/expeditionStart.ts).
 */
export interface StartExpeditionAction {
  type: 'startExpedition'
  /** The card's resource, like "arrows" (the board has one card for each). */
  resource: ResourceKind
  /** The adventurers picked to go, by id (your own character too, if they're going). */
  party: string[]
  player: string
}

/**
 * Send a scouting party on the Expeditions card for this resource (n): 1 to 8 hired heroes, never your
 * own character, with these supplies (see quests/expeditions/scouting/scoutingSend.ts). They're away
 * 10 minutes a stop and come home on a tick; nothing is played.
 */
export interface SendScoutingPartyAction {
  type: 'sendScoutingParty'
  /** The card's resource, like "arrows". */
  resource: ResourceKind
  /** The heroes who go, by id. */
  party: string[]
  /** How much of each supply to send, like { arrows: 15, food: 6 }. Only kinds the party can use are taken. */
  supplies: ResourceAmounts
  player: string
}
