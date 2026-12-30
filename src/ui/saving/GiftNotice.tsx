import { LOCAL_PLAYER } from '../../core/actions'
import { MoneyText } from '../shared/money/MoneyText'
import type { Game } from '../useGame'

/**
 * "You got 5 gold": shown at the top of every screen after the online sync picks up money
 * the admin gave this player (see economy/gifts.ts), until the player presses OK.
 * The money is already in the wallet; this only says where it came from.
 */
export const GiftNotice = ({ game }: { game: Game }) => {
  const note = game.state.giftBox?.note ?? null
  if (note === null) return null
  return (
    <div className="away-notice gift-notice" role="status" data-testid="gift-notice">
      <p>
        You got <MoneyText amount={note} />
      </p>
      <button type="button" className="small-button" onClick={() => game.send({ type: 'dismissGiftNote', player: LOCAL_PLAYER })}>
        OK
      </button>
    </div>
  )
}
