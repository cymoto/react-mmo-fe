/**
 * The Expeditions tab: a board of trips out for resources, one card for each of the seven.
 * You pick a party (the same picker as the Quest board, but your own character is picked like
 * anyone else and can stay home) and press Start on a card; the trip then plays on the Quests tab like a quest, stop by stop, and comes home with its haul.
 * Only one trip, quest or expedition, can be out at a time, so while one is, this tab says so.
 *
 * Each card can also send a scouting party instead (n, ScoutingPicker.tsx): some heroes go
 * without you and come home on their own (the button says how long they'll be away). That works while your own party is away too, so the
 * cards stay up then (without Start), and the parties out are listed with countdowns (ScoutingAway.tsx).
 */
import { useState } from 'react'
import { LOCAL_PLAYER, type StartExpeditionAction } from '../../core/actions'
import type { ActiveQuest } from '../../quests/questRun'
import { expeditionsOnOffer } from '../../quests/expeditions/expeditionBoard'
import { SupplyAmounts } from '../map/HeldAmounts'
import { ResourceIcon } from '../map/ResourceIcon'
import { RESOURCE_LABELS, type ResourceKind } from '../../map/resources'
import { WhoGoes } from '../quests/PartyPicker'
import { ResultNotice } from '../quests/QuestResultNotice'
import { usePartyPicks, type PartyPicks } from '../quests/usePartyPicks'
import { capitalize } from '../shared/text/capitalize'
import type { Game } from '../useGame'
import { expeditionOf, type ExpeditionCard } from './expeditionView'
import { haulWords, riskWords } from './expeditionWords'
import { ScoutingAway } from './ScoutingAway'
import { ScoutingPicker } from './ScoutingPicker'
import { tripTimeOf } from './scoutingView'

/** `onOpenQuests` switches to the Quests tab, where a trip under way is played. */
export const ExpeditionScreen = ({ game, onOpenQuests }: { game: Game; onOpenQuests: () => void }) => {
  const away = game.state.activeQuest
  return (
    <section className="panel" aria-labelledby="expedition-title">
      <h2 id="expedition-title">Expeditions</h2>
      {away && <PartyAway quest={away} onOpenQuests={onOpenQuests} />}
      <ExpeditionBoard game={game} partyAway={away !== null} />
    </section>
  )
}

/** While a trip or a quest is under way: where the party is, and a button to go and play it on the Quests tab. */
const PartyAway = ({ quest, onOpenQuests }: { quest: ActiveQuest; onOpenQuests: () => void }) => {
  const what = expeditionOf(quest) ? 'expedition' : 'quest'
  return (
    <div className="away-notice" data-testid="expedition-away">
      <p>
        Your party is away on the {what} <strong>{capitalize(quest.name)}</strong>. It plays on the Quests tab, and the next expedition can start once they're home. Scouting parties can still go.
      </p>
      <button type="button" className="small-button" data-testid="expedition-go-to-quests" onClick={onOpenQuests}>
        Go to Quests
      </button>
    </div>
  )
}

/**
 * The board: how the last trip went, who's going and the supplies they'll take (only between
 * trips), the scouting parties out, and a card per resource. While your party is away
 * (`partyAway`) the cards have no Start button, but they can still send a scouting party.
 */
const ExpeditionBoard = ({ game, partyAway }: { game: Game; partyAway: boolean }) => {
  const { state } = game
  // Who's going: you (picked like the others here, and starting picked), and the others picked (see quests/usePartyPicks.ts, shared with the Quest board).
  const picks = usePartyPicks(state, { youOptional: true })
  // Which card's scouting party picker is open, if any (screen state only, not saved).
  const [scouting, setScouting] = useState<ResourceKind | null>(null)
  // The type here says which fields the cards use (see expeditionView.ts).
  const cards: readonly ExpeditionCard[] = expeditionsOnOffer(state)
  return (
    <>
      {/* How the last trip went (a quest's or an expedition's: they share the one slot), until OK is pressed. */}
      {!partyAway && state.questResult && <ResultNotice result={state.questResult} game={game} />}
      {!partyAway && <PartyToStart game={game} picks={picks} />}
      <ScoutingAway state={state} />
      <h3 className="section-title">Expeditions</h3>
      <ul className="shop-list">
        {cards.map((card) => (
          <ExpeditionOfferCard
            key={card.resource}
            card={card}
            party={picks.partyToSend}
            canStart={partyAway ? null : picks.anyoneGoing}
            scoutingOpen={scouting === card.resource}
            onScout={() => setScouting(scouting === card.resource ? null : card.resource)}
            game={game}
          />
        ))}
      </ul>
    </>
  )
}

/** Between trips: who's going on the next expedition, and the supplies they'll take. */
const PartyToStart = ({ game, picks }: { game: Game; picks: PartyPicks }) => {
  return (
    <>
      <p className="shop-detail">Send a party out to bring back one resource. Starting a trip puts a new one up for that resource.</p>
      <WhoGoes picks={picks} />
      <p className="shop-detail kingdom-supplies">
        The party takes all the kingdom's supplies (what's left comes back after): <SupplyAmounts supplies={game.state.map.supplies} />
      </p>
    </>
  )
}

/**
 * One trip on the board: its name, resource, risk, stops and haul, a Start button (greyed out
 * until anyone is going; left off, as `canStart` null, while your party is away), and
 * "Send a scouting party", which says how long a party would be away and opens the scouting
 * picker under the card (`scoutingOpen`). `party` is who goes, your own character too if picked.
 */
const ExpeditionOfferCard = (props: {
  card: ExpeditionCard
  party: string[]
  canStart: boolean | null
  scoutingOpen: boolean
  onScout: () => void
  game: Game
}) => {
  const { card, party, canStart, scoutingOpen, onScout, game } = props
  const start = () => {
    const action: StartExpeditionAction = { type: 'startExpedition', resource: card.resource, party, player: LOCAL_PLAYER }
    game.send(action)
  }
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md). Players never see it.
    <li className="shop-card expedition-card" data-testid="expedition-offer">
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
      <div className="button-row expedition-card-buttons">
        {canStart !== null && (
          <button type="button" className="buy-button" data-testid="expedition-start" onClick={start} disabled={!canStart}>
            Start
          </button>
        )}
        <button type="button" className="small-button" data-testid="expedition-scout" aria-expanded={scoutingOpen} onClick={onScout}>
          Send a scouting party ({tripTimeOf(card.stops).toLowerCase()})
        </button>
      </div>
      {/* The key makes a fresh picker (nobody picked, sliders at "enough") for each new card on this resource. */}
      {scoutingOpen && <ScoutingPicker key={`${card.risk}-${card.stops}-${card.haul}`} card={card} game={game} onSent={onScout} />}
    </li>
  )
}
