/**
 * One online sync: pick up any money the admin gave this player, then save online.
 *
 * The order keeps every gift safe:
 *   1. ask the server for waiting gifts,
 *   2. add them to the game with the receiveGifts rule (economy/gifts.ts),
 *   3. upload the save that now holds them,
 *   4. only then tell the server the gifts are picked up ("claim" them).
 * If anything fails on the way, the server keeps the gifts and the next sync hands them out
 * again; the game remembers which gift ids it has added, so none is added twice.
 *
 * During an admin's practice game (practiceGame.ts) a sync does nothing at all: no gifts are
 * fetched or added, nothing is uploaded or claimed.
 */
import { LOCAL_PLAYER, type ReceiveGiftsAction } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import type { GameState } from '../../core/gameState'
import { claimGifts, fetchGifts, uploadSave } from './cloudApi'
import type { GameMessage } from '../gameMessage'
import { isPracticing } from './practiceGame'

/**
 * Runs one sync and says whether the save went up. `leaving` is true when the tab is being hidden
 * or closed: then there's only time for the upload, so gifts wait for the next sync.
 * During a practice game it skips the whole sync and says all is well (there's nothing to save).
 */
export const syncOnline = async (latestState: { current: GameState }, dispatch: (message: GameMessage) => void, leaving: boolean): Promise<boolean> => {
  if (isPracticing()) return true
  if (leaving) return uploadSave(latestState.current)
  const gifts = await fetchGifts()
  if (gifts.length === 0) return uploadSave(latestState.current)

  const action: ReceiveGiftsAction = { type: 'receiveGifts', gifts, player: LOCAL_PLAYER }
  // The page gets the action as usual. The upload can't wait for the page to redraw, so it
  // works out the same new state itself (the rules are pure, so it comes out the same).
  dispatch(action)
  const uploaded = await uploadSave(applyAction(latestState.current, action))
  if (uploaded) await claimGifts(gifts.map((gift) => gift.id))
  return uploaded
}
