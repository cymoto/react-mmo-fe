/**
 * Actions for gifts: money the admin gives a player (see economy/gifts.ts).
 */
import type { ReceivedGift } from '../../economy/gifts'

/** The online sync picked up gifts waiting on the server: add them to the wallet. */
export interface ReceiveGiftsAction {
  type: 'receiveGifts'
  gifts: ReceivedGift[]
  player: string
}

/** The player has seen the "You got 5 gold" note, so hide it. */
export interface DismissGiftNoteAction {
  type: 'dismissGiftNote'
  player: string
}
