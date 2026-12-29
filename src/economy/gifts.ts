/**
 * Gifts: money the admin gives a player from the Admin tab.
 *
 * The admin's gift waits on the server (worker/gifts.ts) until this player's game syncs. The sync
 * (ui/saving/useCloudSave.ts) hands the waiting gifts to the receiveGifts rule here, which adds
 * the money to the wallet and leaves a note like "You got 5 gold" for the screen. Since the money
 * goes into the game itself, the next save carries it, and an open game can't save over it.
 *
 * Each gift has an id from the server. The game remembers the ids it has added (giftBox.receivedIds),
 * so if the same gift comes in twice (a sync cut off before it told the server), it's only added once.
 */
import type { DismissGiftNoteAction, ReceiveGiftsAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { MONEY_TIERS, type MoneyTierId } from '../config/money'
import { MAX_GIFT_DIGITS, MAX_REMEMBERED_GIFTS } from '../config/gifts'
import { addMoney, tierValue, type Money } from './money'
import { earn } from './wallet'

export { MAX_REMEMBERED_GIFTS }

/** One gift as the server sends it: `count` of one money tier, like { tier: 'gold', count: '5' }. The count is text, since it can be huge. */
export interface ReceivedGift {
  id: number
  tier: string
  count: string
}

/** What the game remembers about gifts (state.giftBox; missing in a game that never got one). */
export interface GiftBox {
  /** The money that came in as gifts since the player last pressed OK on the note, or null for no note. */
  note: Money | null
  /** The ids of the gifts added lately, newest last (at most MAX_REMEMBERED_GIFTS). */
  receivedIds: number[]
}

/** The gift as money, or null when its tier or count can't be read (a whole number above 0, at most MAX_GIFT_DIGITS digits). */
export const giftAmount = (gift: ReceivedGift): Money | null => {
  const tier = MONEY_TIERS.find((each) => each.id === gift.tier)
  const countOk = new RegExp(`^[1-9][0-9]{0,${MAX_GIFT_DIGITS - 1}}$`).test(gift.count)
  // BigInt("5") reads the text as an exact whole number; tierValue is what one of that tier is worth in copper.
  return tier && countOk ? BigInt(gift.count) * tierValue(tier.id as MoneyTierId) : null
}

/** The rule for receiveGifts: adds every gift not added before to the wallet and to the note. */
export const receiveGifts = (state: GameState, action: ReceiveGiftsAction): GameState => {
  const box = giftBoxOf(state)
  const fresh = action.gifts.filter((gift) => !box.receivedIds.includes(gift.id))
  if (fresh.length === 0) return state
  const total = totalOf(fresh)
  const receivedIds = [...box.receivedIds, ...fresh.map((gift) => gift.id)].slice(-MAX_REMEMBERED_GIFTS)
  const note = total > 0n ? addMoney(box.note ?? 0n, total) : box.note
  return { ...earn(state, total), giftBox: { note, receivedIds } }
}

/** The rule for dismissGiftNote: the player pressed OK, so the note goes away (the money stays). */
export const dismissGiftNote = (state: GameState, _action: DismissGiftNoteAction): GameState => {
  return { ...state, giftBox: { ...giftBoxOf(state), note: null } }
}

/** The game's gift box, or an empty one for a game that never got a gift (older saves have none). */
const giftBoxOf = (state: GameState): GiftBox => {
  return state.giftBox ?? { note: null, receivedIds: [] }
}

/** All these gifts added up, skipping any that can't be read. */
const totalOf = (gifts: ReceivedGift[]): Money => {
  return gifts.reduce((sum, gift) => addMoney(sum, giftAmount(gift) ?? 0n), 0n as Money)
}
