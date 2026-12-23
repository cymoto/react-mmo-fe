/**
 * The Mail tab: letters about fights at the top (an ambushed convoy, or a
 * village under attack), then trade offers from other kingdoms, newest first.
 *
 * - A fight letter says what's at stake and has a Fight button. While that
 *   fight's battle is on (and until its result has been seen), the Mail tab
 *   shows the battle instead of the letters (see FightBattle.tsx).
 * - Each offer shows who sent it, what they give, what they want, and how
 *   long until they take it back, with Accept and Deny buttons.
 * The rules live in src/mail/ and src/map/fights.ts; this file only draws
 * them and sends the player's choice.
 */
import { useEffect } from 'react'
import { LOCAL_PLAYER } from '../core/actions'
import { formatCoins } from '../economy/coins'
import { isFightLetter } from '../mail/fightLetters'
import { isTradeOffer, unreadCount } from '../mail/inbox'
import { cantAcceptReason, type Goods, type TradeOffer } from '../mail/tradeOffers'
import { RESOURCE_LABELS } from '../map/resources'
import { secondsUntil } from './countdowns'
import { FightBattle } from './FightBattle'
import { FightLetterCard } from './FightLetterCard'
import { fightOnScreen } from './fightOnScreen'
import { fightTitle } from './fightText'
import { formatDuration } from './formatDuration'
import { ResourceAmount } from './map/ResourceIcon'
import type { Game } from './useGame'

/** `onOpenMap` switches to the Map tab (for the button after a fight). */
export function MailScreen({ game, onOpenMap }: { game: Game; onOpenMap: () => void }) {
  const { state, send } = game
  const unread = unreadCount(state.mail)

  // Opening the Mail tab counts as reading the mail, so the tab's count goes away.
  // useEffect runs after the screen is drawn, and again whenever `unread` changes (a new letter came).
  useEffect(() => {
    if (unread > 0) send({ type: 'markMailRead', player: LOCAL_PLAYER })
  }, [unread, send])

  // A fight's battle under way (or just over) takes over the tab.
  const shown = fightOnScreen(state)
  if (shown) {
    const title = 'result' in shown ? fightTitle(shown.result.kind, shown.result.villageName) : fightTitle(shown.fight.kind, shown.villageName)
    return (
      <section className="panel" aria-label={title}>
        <h2>Battle</h2>
        <FightBattle game={game} shown={shown} onOpenMap={onOpenMap} />
      </section>
    )
  }
  return <Letters game={game} />
}

/** The fight letters (newest first) and then the trade offers (newest first). */
function Letters({ game }: { game: Game }) {
  const { letters } = game.state.mail
  // filter() makes a copy (so reverse() doesn't change the list in the state) with only one kind of letter.
  const fights = letters.filter(isFightLetter).reverse()
  const offers = letters.filter(isTradeOffer).reverse()

  return (
    <section className="panel" aria-labelledby="mail-title">
      <h2 id="mail-title">Mail</h2>
      {fights.length > 0 && (
        <>
          <h3 className="section-title">Fights waiting</h3>
          <ul className="shop-list">
            {fights.map((letter) => (
              <FightLetterCard key={letter.id} letter={letter} game={game} />
            ))}
          </ul>
        </>
      )}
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
    </section>
  )
}

/** One trade offer with its Accept and Deny buttons. */
function TradeOfferCard({ offer, game }: { offer: TradeOffer; game: Game }) {
  const { state, send } = game
  const reason = cantAcceptReason(state, offer)
  // lastTickAt moves forward every second, so it works as "now" for the countdown.
  const secondsLeft = secondsUntil(offer.expiresAt, state.lastTickAt)
  const accept = () => send({ type: 'acceptTrade', letter: offer.id, player: LOCAL_PLAYER })
  const deny = () => send({ type: 'denyTrade', letter: offer.id, player: LOCAL_PLAYER })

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
      <div className="mail-buttons">
        {/* Greyed out when you're short of what they want. The rules refuse it too. */}
        <button type="button" className="small-button" onClick={accept} disabled={reason !== null} title={reason ?? undefined}>
          Accept
        </button>
        <button type="button" className="small-button small-button-danger" onClick={deny}>
          Deny
        </button>
        {reason && <span className="shop-detail">{reason}</span>}
      </div>
    </li>
  )
}

/** Copper as coins ("15 bronze"), anything else as its picture and a number. */
function GoodsAmount({ goods }: { goods: Goods }) {
  if (goods.resource === 'copper') return <strong>{formatCoins(goods.amount)}</strong>
  return (
    <strong>
      <ResourceAmount kind={goods.resource} amount={goods.amount} />
      {RESOURCE_LABELS[goods.resource]}
    </strong>
  )
}
