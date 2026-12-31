/**
 * The Mail tab: letters about fights at the top (an ambushed convoy, or a
 * village under attack), then trade offers from other kingdoms, newest first.
 *
 * - A fight letter says what's at stake and has a Fight button. While that
 *   fight's battle is on (and until its result has been seen), the Mail tab
 *   shows the battle instead of the letters (see landFight/FightBattle.tsx).
 * - Naval fight letters (pirates at sea, or raiding the port) work the same
 *   way, with a sea battle (see navalFight/NavalFightBattle.tsx).
 * - A scouting party that got back sends a letter saying how it went (ScoutingLetters.tsx).
 * - Each offer shows who sent it, what they give, what they want, and how
 *   long until they take it back, with Accept and Deny buttons (TradeOffers.tsx).
 * The rules live in src/mail/ and src/map/raids/fights.ts; this file only draws
 * them and sends the player's choice.
 */
import { useEffect } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { isFightLetter, type FightLetter } from '../../mail/fightLetters'
import { isTradeOffer, unreadCount } from '../../mail/inbox'
import { isNavalFightLetter, type NavalFightLetter } from '../../mail/navalFightLetters'
import { FightBattle } from './landFight/FightBattle'
import { FightLetterCard } from './landFight/FightLetterCard'
import { fightOnScreen, shownFightDetails, type FightOnScreen } from './landFight/fightOnScreen'
import { fightTitle } from './landFight/fightText'
import { NavalFightBattle } from './navalFight/NavalFightBattle'
import { NavalFightLetterCard } from './navalFight/NavalFightLetterCard'
import { navalFightOnScreen, type NavalFightOnScreen } from './navalFight/navalFightOnScreen'
import { navalFightTitle } from './navalFight/navalFightText'
import { newestFirst } from './newestFirst'
import { isScoutingLetter } from '../../mail/scoutingLetters'
import { ScoutingLetters } from './ScoutingLetters'
import { TradeOffers } from './TradeOffers'
import type { Game } from '../useGame'

/** `onOpenMap` switches to the Map tab (for the button after a fight). */
export const MailScreen = ({ game, onOpenMap }: { game: Game; onOpenMap: () => void }) => {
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
const useMarkMailReadWhileOpen = ({ state, send }: Game): void => {
  const unread = unreadCount(state.mail)
  useEffect(() => {
    if (unread > 0) send({ type: 'markMailRead', player: LOCAL_PLAYER })
  }, [unread, send])
}

/** The battle of the fight on screen, in the tab's panel, named for the fight (like "Defend Ashford"). */
const BattlePanel = ({ game, shown, onOpenMap }: { game: Game; shown: FightOnScreen; onOpenMap: () => void }) => {
  const { kind, villageName } = shownFightDetails(shown)
  return (
    <section className="panel" aria-label={fightTitle(kind, villageName)}>
      <h2>Battle</h2>
      <FightBattle game={game} shown={shown} onOpenMap={onOpenMap} />
    </section>
  )
}

/** A naval fight's sea battle in the tab's panel, named for the fight ("Pirates at sea" or "Defend the port"). */
const NavalBattlePanel = ({ game, shown, onOpenMap }: { game: Game; shown: NavalFightOnScreen; onOpenMap: () => void }) => {
  return (
    <section className="panel" aria-label={navalFightTitle(shown.kind)}>
      <h2>Battle</h2>
      <NavalFightBattle game={game} shown={shown} onOpenMap={onOpenMap} />
    </section>
  )
}

/** The fight letters (newest first), then the scouting parties' letters, then the trade offers (each newest first). */
const Letters = ({ game }: { game: Game }) => {
  const { letters } = game.state.mail
  return (
    <section className="panel" aria-labelledby="mail-title">
      <h2 id="mail-title">Mail</h2>
      <FightLetters game={game} letters={newestFirst(letters, isFightLetter)} navalLetters={newestFirst(letters, isNavalFightLetter)} />
      <ScoutingLetters letters={newestFirst(letters, isScoutingLetter)} />
      <TradeOffers game={game} offers={newestFirst(letters, isTradeOffer)} />
    </section>
  )
}

/** "Fights waiting" and a card for each (the garrison's first, then the naval ones), or nothing at all while no fight waits. */
const FightLetters = ({ game, letters, navalLetters }: { game: Game; letters: FightLetter[]; navalLetters: NavalFightLetter[] }) => {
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
