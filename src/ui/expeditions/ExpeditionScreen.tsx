/**
 * The Expeditions tab: a board of trips out for resources, one card for each of the seven.
 * You pick a party (the same picker as the Quest board) and press Start on a card; the
 * trip then plays on the Quests tab like a quest, stop by stop, and comes home with its haul.
 * Only one trip, quest or expedition, can be out at a time, so while one is, this tab says so.
 */
import { LOCAL_PLAYER, type StartExpeditionAction } from '../../core/actions'
import type { ActiveQuest } from '../../quests/questRun'
import { expeditionsOnOffer } from '../../quests/expeditions/expeditionBoard'
import { SupplyAmounts } from '../map/HeldAmounts'
import { ResourceIcon } from '../map/ResourceIcon'
import { RESOURCE_LABELS } from '../../map/resources'
import { WhoGoes } from '../quests/PartyPicker'
import { ResultNotice } from '../quests/QuestResultNotice'
import { usePartyPicks } from '../quests/usePartyPicks'
import { capitalize } from '../shared/text/capitalize'
import type { Game } from '../useGame'
import { expeditionOf, type ExpeditionCard } from './expeditionView'
import { haulWords, riskWords } from './expeditionWords'

/** `onOpenQuests` switches to the Quests tab, where a trip under way is played. */
export const ExpeditionScreen = ({ game, onOpenQuests }: { game: Game; onOpenQuests: () => void }) => {
  const away = game.state.activeQuest
  return (
    <section className="panel" aria-labelledby="expedition-title">
      <h2 id="expedition-title">Expeditions</h2>
      {away ? <PartyAway quest={away} onOpenQuests={onOpenQuests} /> : <ExpeditionBoard game={game} />}
    </section>
  )
}

/** While a trip or a quest is under way: where the party is, and a button to go and play it on the Quests tab. */
const PartyAway = ({ quest, onOpenQuests }: { quest: ActiveQuest; onOpenQuests: () => void }) => {
  const what = expeditionOf(quest) ? 'expedition' : 'quest'
  return (
    <div className="away-notice" data-testid="expedition-away">
      <p>
        Your party is away on the {what} <strong>{capitalize(quest.name)}</strong>. It plays on the Quests tab, and the next expedition can start once they're home.
      </p>
      <button type="button" className="small-button" data-testid="expedition-go-to-quests" onClick={onOpenQuests}>
        Go to Quests
      </button>
    </div>
  )
}

/** The board between trips: how the last one went, who's going, the supplies they'll take, and a card per resource. */
const ExpeditionBoard = ({ game }: { game: Game }) => {
  const { state } = game
  // Who's going: you, and the others picked (see quests/usePartyPicks.ts, shared with the Quest board).
  const picks = usePartyPicks(state)
  // The type here says which fields the cards use (see expeditionView.ts).
  const cards: readonly ExpeditionCard[] = expeditionsOnOffer(state)
  return (
    <>
      {/* How the last trip went (a quest's or an expedition's: they share the one slot), until OK is pressed. */}
      {state.questResult && <ResultNotice result={state.questResult} game={game} />}
      <p className="shop-detail">Send a party out to bring back one resource. Starting a trip puts a new one up for that resource.</p>
      <WhoGoes picks={picks} />
      <p className="shop-detail kingdom-supplies">
        The party takes all the kingdom's supplies (what's left comes back after): <SupplyAmounts supplies={state.map.supplies} />
      </p>
      <h3 className="section-title">Expeditions</h3>
      <ul className="shop-list">
        {cards.map((card) => (
          <ExpeditionOfferCard key={card.resource} card={card} party={picks.party} canStart={picks.anyoneGoing} game={game} />
        ))}
      </ul>
    </>
  )
}

/** One trip on the board: its name, resource, risk, stops and haul, and a Start button (greyed out until anyone is going). */
const ExpeditionOfferCard = ({ card, party, canStart, game }: { card: ExpeditionCard; party: string[]; canStart: boolean; game: Game }) => {
  const start = () => {
    const action: StartExpeditionAction = { type: 'startExpedition', resource: card.resource, party, player: LOCAL_PLAYER }
    game.send(action)
  }
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md). Players never see it.
    <li className="shop-card" data-testid="expedition-offer">
      <div>
        <h3>
          <ResourceIcon kind={card.resource} /> {capitalize(card.title)}
        </h3>
        <p className="shop-detail">
          {RESOURCE_LABELS[card.resource]} · <span className={`expedition-risk expedition-risk-${card.risk.toLowerCase()}`}>{riskWords(card.risk)}</span> · {card.stops} stops
        </p>
        <p className="shop-detail">
          Haul: <strong>{haulWords(card.resource, card.haul)}</strong> to the kingdom, plus experience for everyone
        </p>
      </div>
      <button type="button" className="buy-button" data-testid="expedition-start" onClick={start} disabled={!canStart}>
        Start
      </button>
    </li>
  )
}
