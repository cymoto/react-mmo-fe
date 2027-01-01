import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import type { QuestOffer } from '../../quests/questBoard'
import { capitalize } from '../shared/text/capitalize'
import { SupplyAmounts } from '../map/HeldAmounts'
import { usePartyPicks } from './usePartyPicks'
import { unlockLineForBossQuest } from '../../map/townUnlocks'
import { WhoGoes } from './PartyPicker'
import { QuestStop } from './QuestStop'
import { ResultNotice } from './QuestResultNotice'
import { AidOfferCard } from './AidOfferCard'
import { UniqueQuestCard } from '../uniqueHeroes/UniqueQuestCard'
import { UniqueQuestStop } from '../uniqueHeroes/UniqueQuestStop'
import { uniqueQuestsOnOffer } from '../../uniqueHeroes/quests/questBook'
import type { Game } from '../useGame'

/**
 * The quest board. While a quest is under way it shows the current stop instead.
 * Otherwise it shows how the last quest went (once), the quests to pick from,
 * and the adventurers you can take along.
 */
export const QuestScreen = ({ game }: { game: Game }) => {
  const quest = game.state.activeQuest
  return (
    <section className="panel" aria-labelledby="quest-title">
      <h2 id="quest-title">{quest ? capitalize(quest.name) : 'Quest board'}</h2>
      {/* A unique hero's quest (see src/uniqueHeroes/) shows its written scenes instead of the usual stops. */}
      {quest ? quest.unique ? <UniqueQuestStop quest={quest} game={game} /> : <QuestStop quest={quest} game={game} /> : <QuestBoard game={game} />}
    </section>
  )
}

/**
 * The board between quests: how the last one went, who's going, the supplies they'll take, and the quests on offer.
 * Your own character always goes, so they're shown on their own and only the others can be picked.
 */
const QuestBoard = ({ game }: { game: Game }) => {
  const { state } = game
  // Who's going: you, and the others picked (see usePartyPicks.ts, shared with the Expeditions board).
  const picks = usePartyPicks(state)
  const { party, anyoneGoing } = picks

  return (
    <>
      {state.questResult && <ResultNotice result={state.questResult} game={game} />}
      <WhoGoes picks={picks} />
      <SuppliesToTake game={game} />
      <h3 className="section-title">Quests</h3>
      <ul className="shop-list">
        {/* Each unique hero's next quest comes first (see uniqueHeroes/quests/questBook.ts): it's on the board until they've joined. */}
        {uniqueQuestsOnOffer(state).map((story) => (
          <UniqueQuestCard key={story.id} story={story} party={party} game={game} />
        ))}
        {/* An aid quest (see quests/aid/aidBoard.ts) has its own card, after the usual quests. */}
        {aidLast(state.questOffers).map((offer) =>
          offer.aid ? (
            <AidOfferCard key={offer.id} offer={offer} party={party} canStart={anyoneGoing} game={game} />
          ) : (
            <OfferCard key={offer.id} offer={offer} party={party} canStart={anyoneGoing} game={game} />
          ),
        )}
      </ul>
    </>
  )
}

/** The quests in board order, but with the aid quest (if any) last. */
const aidLast = (offers: readonly QuestOffer[]): QuestOffer[] => {
  return [...offers.filter((offer) => !offer.aid), ...offers.filter((offer) => offer.aid)]
}

/** The kingdom's supplies, which the party takes with them (what's left comes back after). */
const SuppliesToTake = ({ game }: { game: Game }) => {
  const { supplies } = game.state.map
  return (
    <p className="shop-detail kingdom-supplies">
      The party takes all the kingdom's supplies (an aid quest's food and medicine go first, as its cargo):{' '}
      <SupplyAmounts supplies={supplies} />
    </p>
  )
}

/**
 * One quest on the board: its name, villain, stops and reward, the town winning it unlocks (if any),
 * and a Start button (greyed out until anyone is going).
 */
const OfferCard = ({ offer, party, canStart, game }: { offer: QuestOffer; party: string[]; canStart: boolean; game: Game }) => {
  const start = () => game.send({ type: 'startQuest', offer: offer.id, party, player: LOCAL_PLAYER })
  // A boss quest names the one town winning it opens (offer.unlocks; n: "make it so quest unlocks
  // specific village"), like "Win to unlock Ashford". Null for a quest that unlocks nothing.
  const unlockLine = unlockLineForBossQuest(game.state.map, offer)
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md).
    <li className="shop-card" data-testid="quest-offer">
      <div>
        <h3>{capitalize(offer.name)}</h3>
        <p className="shop-detail">
          Villain: <strong>{offer.villain}</strong> · {offer.stops} stops · CR {offer.challengeRating}
        </p>
        {unlockLine && (
          <p className="shop-detail quest-unlock" data-testid="quest-unlock">
            <strong>{unlockLine}</strong>
          </p>
        )}
        {offer.clearsCamp && <p className="shop-detail">Coming home clears the camp, so that road's convoys are safer again.</p>}
        <p className="shop-detail">
          Reward: <strong>{formatMoney(offer.reward.copper)}</strong> and <strong>{offer.reward.experience} experience</strong>{' '}
          each, maybe an item
        </p>
      </div>
      <button type="button" className="buy-button" data-testid="quest-start" onClick={start} disabled={!canStart}>
        Start
      </button>
    </li>
  )
}
