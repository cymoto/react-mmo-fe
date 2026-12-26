/**
 * The Mail tab: letters about fights at the top (an ambushed convoy, or a
 * village under attack), then trade offers from other kingdoms, newest first.
 *
 * - A fight letter says what's at stake and has a Fight button. While that
 *   fight's battle is on (and until its result has been seen), the Mail tab
 *   shows the battle instead of the letters (see landFight/FightBattle.tsx).
 * - Naval fight letters (pirates at sea, or raiding the port) work the same
 *   way, with a sea battle (see navalFight/NavalFightBattle.tsx).
 * - Each offer shows who sent it, what they give, what they want, and how
 *   long until they take it back, with Accept and Deny buttons.
 * The rules live in src/mail/ and src/map/raids/fights.ts; this file only draws
 * them and sends the player's choice.
 */
import { useEffect } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { isFightLetter, type FightLetter } from '../../mail/fightLetters'
import { isTradeOffer, unreadCount } from '../../mail/inbox'
import { isNavalFightLetter, type NavalFightLetter } from '../../mail/navalFightLetters'
import { cantAcceptReason, type Goods, type TradeOffer } from '../../mail/tradeOffers'
import { RESOURCE_LABELS } from '../../map/resources'
import { secondsUntil } from '../shared/text/countdowns'
import { disabledFor } from '../shared/text/disabledFor'
import { FightBattle } from './landFight/FightBattle'
import { FightLetterCard } from './landFight/FightLetterCard'
import { fightOnScreen, shownFightDetails, type FightOnScreen } from './landFight/fightOnScreen'
import { fightTitle } from './landFight/fightText'
import { NavalFightBattle } from './navalFight/NavalFightBattle'
import { NavalFightLetterCard } from './navalFight/NavalFightLetterCard'
import { navalFightOnScreen, type NavalFightOnScreen } from './navalFight/navalFightOnScreen'
import { navalFightTitle } from './navalFight/navalFightText'
import { formatDuration } from '../shared/text/formatDuration'
import { ResourceAmount } from '../map/ResourceIcon'
import { newestFirst } from './newestFirst'
import { ReasonNote } from '../shared/ReasonNote'
import type { Game } from '../useGame'

/** `onOpenMap` switches to the Map tab (for the button after a fight). */
export function MailScreen({ game, onOpenMap }: { game: Game; onOpenMap: () => void }) {
  useMarkMailReadWhileOpen(game)
  // A fight's battle under way (or just over) takes over the tab.
  const shown = fightOnScreen(game.state)
  if (shown) return <BattlePanel game={game} shown={shown} onOpenMap={onOpenMap} />
  // So does a naval fight's sea battle.
  const naval = navalFightOnScreen(game.state)
  if (naval) return <NavalBattlePanel game={game} shown={naval} onOpenMap={onOpenMap} />
  return <Letters game={game} />
}

/**
 * Opening the Mail tab counts as reading the mail, so the tab's count goes away.
 * useEffect runs after the screen is drawn, and again whenever `unread` changes
 * (a new letter came while the tab was open), so that letter is read too.
 */
function useMarkMailReadWhileOpen({ state, send }: Game): void {
  const unread = unreadCount(state.mail)
  useEffect(() => {
    if (unread > 0) send({ type: 'markMailRead', player: LOCAL_PLAYER })
  }, [unread, send])
}

/** The battle of the fight on screen, in the tab's panel, named for the fight (like "Defend Ashford"). */
function BattlePanel({ game, shown, onOpenMap }: { game: Game; shown: FightOnScreen; onOpenMap: () => void }) {
  const { kind, villageName } = shownFightDetails(shown)
  return (
    <section className="panel" aria-label={fightTitle(kind, villageName)}>
      <h2>Battle</h2>
      <FightBattle game={game} shown={shown} onOpenMap={onOpenMap} />
    </section>
  )
}

/** A naval fight's sea battle in the tab's panel, named for the fight ("Pirates at sea" or "Defend the port"). */
function NavalBattlePanel({ game, shown, onOpenMap }: { game: Game; shown: NavalFightOnScreen; onOpenMap: () => void }) {
  return (
    <section className="panel" aria-label={navalFightTitle(shown.kind)}>
      <h2>Battle</h2>
      <NavalFightBattle game={game} shown={shown} onOpenMap={onOpenMap} />
    </section>
  )
}

/** The fight letters (newest first) and then the trade offers (newest first). */
function Letters({ game }: { game: Game }) {
  const { letters } = game.state.mail
  return (
    <section className="panel" aria-labelledby="mail-title">
      <h2 id="mail-title">Mail</h2>
      <FightLetters game={game} letters={newestFirst(letters, isFightLetter)} navalLetters={newestFirst(letters, isNavalFightLetter)} />
      <TradeOffers game={game} offers={newestFirst(letters, isTradeOffer)} />
    </section>
  )
}

/** "Fights waiting" and a card for each (the garrison's first, then the naval ones), or nothing at all while no fight waits. */
function FightLetters({ game, letters, navalLetters }: { game: Game; letters: FightLetter[]; navalLetters: NavalFightLetter[] }) {
  if (letters.length === 0 && navalLetters.length === 0) return null
  return (
    <>
      <h3 className="section-title">Fights waiting</h3>
      <ul className="shop-list">
        {letters.map((letter) => (
          <FightLetterCard key={letter.id} letter={letter} game={game} />
        ))}
        {navalLetters.map((letter) => (
          <NavalFightLetterCard key={letter.id} letter={letter} game={game} />
        ))}
      </ul>
    </>
  )
}

/** "Trade offers" and a card for each, or a note when none is waiting. */
function TradeOffers({ game, offers }: { game: Game; offers: TradeOffer[] }) {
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
function TradeOfferCard({ offer, game }: { offer: TradeOffer; game: Game }) {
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
function TradeButtons({ offer, game }: { offer: TradeOffer; game: Game }) {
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
function GoodsAmount({ goods }: { goods: Goods }) {
  if (goods.resource === 'copper') return <strong>{formatMoney(goods.amount)}</strong>
  return (
    <strong>
      <ResourceAmount kind={goods.resource} amount={goods.amount} />
      {RESOURCE_LABELS[goods.resource]}
    </strong>
  )
}
