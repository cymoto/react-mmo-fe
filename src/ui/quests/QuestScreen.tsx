import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import type { QuestOffer } from '../../quests/questBoard'
import { MAX_PARTY } from '../../quests/questRun'
import { capitalize } from '../shared/text/capitalize'
import { playerHero } from '../../heroes/playerCharacter'
import { SupplyAmounts } from '../map/HeldAmounts'
import { startingPicks, stillHired } from './partyPicks'
import { captainQuestBlock } from '../../port/captains'
import { unlockLineForBossQuest } from '../../map/townUnlocks'
import { AlwaysGoing, PartyPicker } from './PartyPicker'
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
  const you = playerHero(state)
  // Everyone but your own character is shown (you always go, on top of them).
  const others = state.adventurers.filter((adventurer) => adventurer.id !== you?.id)
  // A ship's captain can't go (n): they're greyed out with why, like "Captain of the Gull".
  const whyNot = (id: string) => captainQuestBlock(state, id)
  const pickable = others.filter((adventurer) => whyNot(adventurer.id) === null)
  // Which adventurers are picked to go. useState keeps the list between redraws; it's only
  // screen state (the rules hear about it when Start is pressed), so it isn't saved.
  // It starts with everyone picked when they all fit in one party (the function runs once, when the board opens).
  const [picked, setPicked] = useState<string[]>(() => startingPicks(pickable, MAX_PARTY))
  // Forget anyone who has since been dismissed (or made a captain).
  const party = stillHired(picked, pickable)
  // Start works once anyone at all is going: you, or someone picked.
  const anyoneGoing = you !== undefined || party.length > 0

  return (
    <>
      {state.questResult && <ResultNotice result={state.questResult} game={game} />}
      {you && <AlwaysGoing you={you} />}
      {others.length === 0 ? (
        <p className="shop-detail">Hire adventurers at the inn to take more along.</p>
      ) : (
        <PartyPicker adventurers={others} party={party} whyNot={whyNot} onChange={setPicked} />
      )}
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
 * One quest on the board: its name, villain, stops and reward, which town winning it unlocks,
 * and a Start button (greyed out until anyone is going).
 */
const OfferCard = ({ offer, party, canStart, game }: { offer: QuestOffer; party: string[]; canStart: boolean; game: Game }) => {
  const start = () => game.send({ type: 'startQuest', offer: offer.id, party, player: LOCAL_PLAYER })
  // Every usual quest's villain fights as a boss, so winning it opens the next locked town
  // (n: "for quests say which village quests unlock"). Null once every town is open.
  const unlockLine = unlockLineForBossQuest(game.state.map)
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
