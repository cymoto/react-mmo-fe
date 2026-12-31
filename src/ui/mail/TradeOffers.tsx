/**
 * The Mail tab's trade offers (see MailScreen.tsx): a card for each offer from
 * another kingdom, saying who sent it, what they give, what they want, and how
 * long until they take it back, with Accept and Deny buttons.
 * The rules live in src/mail/tradeOffers.ts; this only draws them and sends the choice.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import type { Goods, TradeOffer } from '../../mail/tradeOffers'
import { cantAcceptReason } from '../../mail/trading'
import { RESOURCE_LABELS } from '../../map/resources'
import { ResourceAmount } from '../map/ResourceIcon'
import { ReasonNote } from '../shared/ReasonNote'
import { secondsUntil } from '../shared/text/countdowns'
import { disabledFor } from '../shared/text/disabledFor'
import { formatDuration } from '../shared/text/formatDuration'
import type { Game } from '../useGame'

/** "Trade offers" and a card for each, or a note when none is waiting. */
export const TradeOffers = ({ game, offers }: { game: Game; offers: TradeOffer[] }) => {
  return (
    <>
      <h3 className="section-title">Trade offers</h3>
      <p className="shop-detail">Other kingdoms send trade offers now and then. Each one is taken back after a while.</p>
      {offers.length === 0 ? (
        <p className="shop-detail">No offers right now.</p>
      ) : (
        <ul className="shop-list">
          {offers.map((offer) => (
            <TradeOfferCard key={offer.id} offer={offer} game={game} />
          ))}
        </ul>
      )}
    </>
  )
}

/** One trade offer with its Accept and Deny buttons. */
const TradeOfferCard = ({ offer, game }: { offer: TradeOffer; game: Game }) => {
  const { state } = game
  // lastTickAt moves forward every second, so it works as "now" for the countdown.
  const secondsLeft = secondsUntil(offer.expiresAt, state.lastTickAt)
  return (
    <li className="shop-card">
      <div>
        <h3>Trade offer from {offer.from}</h3>
        <p className="shop-detail">
          They give: <GoodsAmount goods={offer.gives} />
        </p>
        <p className="shop-detail">
          They want: <GoodsAmount goods={offer.wants} />
        </p>
        <p className="shop-detail">Taken back in {formatDuration(secondsLeft)}</p>
      </div>
      <TradeButtons offer={offer} game={game} />
    </li>
  )
}

/** Accept (greyed out, with the reason, when you're short of what they want; the rules refuse it too) and Deny. */
const TradeButtons = ({ offer, game }: { offer: TradeOffer; game: Game }) => {
  const { state, send } = game
  const reason = cantAcceptReason(state, offer)
  const accept = () => send({ type: 'acceptTrade', letter: offer.id, player: LOCAL_PLAYER })
  const deny = () => send({ type: 'denyTrade', letter: offer.id, player: LOCAL_PLAYER })
  return (
    <div className="mail-buttons">
      <button type="button" className="small-button" onClick={accept} {...disabledFor(reason)}>
        Accept
      </button>
      <button type="button" className="small-button small-button-danger" onClick={deny}>
        Deny
      </button>
      <ReasonNote reason={reason} />
    </div>
  )
}

/** Copper as coins ("15 bronze"), anything else as its picture and a number. */
const GoodsAmount = ({ goods }: { goods: Goods }) => {
  if (goods.resource === 'copper') return <strong>{formatMoney(goods.amount)}</strong>
  return (
    <strong>
      <ResourceAmount kind={goods.resource} amount={goods.amount} />
      {RESOURCE_LABELS[goods.resource]}
    </strong>
  )
}
