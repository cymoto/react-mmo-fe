/**
 * Actions on quests: starting one, picking choices, going on, and closing the
 * result.
 */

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
