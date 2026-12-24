/**
 * Actions in the Mail: trade offers and marking letters read.
 */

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
