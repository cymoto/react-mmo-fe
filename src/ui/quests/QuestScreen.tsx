import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { gearInfo } from '../../gear/gear'
import type { Adventurer } from '../../heroes/adventurers'
import type { QuestOffer } from '../../quests/questBoard'
import { MAX_PARTY, type QuestResult } from '../../quests/questRun'
import { capitalize } from '../shared/text/capitalize'
import { HeroPortrait } from '../shared/HeroPortrait'
import { PlayerHeroTag } from '../shared/PlayerHeroTag'
import { playerHero } from '../../heroes/playerCharacter'
import { SupplyAmounts } from '../map/HeldAmounts'
import { startingPicks, stillHired, togglePick } from './partyPicks'
import { isAtSea } from '../../port/captains'
import { QuestStop } from './QuestStop'
import type { Game } from '../useGame'
import { classNames } from '../shared/classNames'

/**
 * The quest board. While a quest is under way it shows the current stop instead.
 * Otherwise it shows how the last quest went (once), the quests to pick from,
 * and the adventurers you can take along.
 */
export function QuestScreen({ game }: { game: Game }) {
  const quest = game.state.activeQuest
  return (
    <section className="panel" aria-labelledby="quest-title">
      <h2 id="quest-title">{quest ? capitalize(quest.name) : 'Quest board'}</h2>
      {quest ? <QuestStop quest={quest} game={game} /> : <QuestBoard game={game} />}
    </section>
  )
}

/**
 * The board between quests: how the last one went, who's going, the supplies they'll take, and the quests on offer.
 * Your own character always goes, so they're shown on their own and only the others can be picked.
 */
function QuestBoard({ game }: { game: Game }) {
  const { state } = game
  const you = playerHero(state)
  // Everyone but your own character can be picked (you always go, on top of them), and
  // nobody away at sea captaining a ship on a trade trip (they're back when the trip is).
  const pickable = state.adventurers.filter((adventurer) => adventurer.id !== you?.id && !isAtSea(state, adventurer.id))
  // Which adventurers are picked to go. useState keeps the list between redraws; it's only
  // screen state (the rules hear about it when Start is pressed), so it isn't saved.
  // It starts with everyone picked when they all fit in one party (the function runs once, when the board opens).
  const [picked, setPicked] = useState<string[]>(() => startingPicks(pickable, MAX_PARTY))
  // Forget anyone who has since been dismissed.
  const party = stillHired(picked, pickable)
  // Start works once anyone at all is going: you, or someone picked.
  const anyoneGoing = you !== undefined || party.length > 0

  return (
    <>
      {state.questResult && <ResultNotice result={state.questResult} game={game} />}
      {you && <AlwaysGoing you={you} />}
      {pickable.length === 0 ? (
        <p className="shop-detail">Hire adventurers at the inn to take more along.</p>
      ) : (
        <PartyPicker adventurers={pickable} party={party} onChange={setPicked} />
      )}
      <SuppliesToTake game={game} />
      <h3 className="section-title">Quests</h3>
      <ul className="shop-list">
        {state.questOffers.map((offer) => (
          <OfferCard key={offer.id} offer={offer} party={party} canStart={anyoneGoing} game={game} />
        ))}
      </ul>
    </>
  )
}

/** Your own character, who goes on every quest: shown pressed in, and it can't be taken out. */
function AlwaysGoing({ you }: { you: Adventurer }) {
  return (
    <>
      <h3 className="section-title">Going on every quest</h3>
      <div className="button-row party-picker">
        <button type="button" className="small-button small-button-picked" aria-pressed disabled>
          <HeroPortrait adventurer={you} />
          {you.name} (level {you.level})
          <PlayerHeroTag />
        </button>
      </div>
    </>
  )
}

/** "Welcome back" (or "everyone fell") with what the last quest brought home. */
function ResultNotice({ result, game }: { result: QuestResult; game: Game }) {
  const dismiss = () => game.send({ type: 'dismissQuestResult', player: LOCAL_PLAYER })
  return (
    <div className="away-notice">
      <p>
        <ResultText result={result} />
      </p>
      <button type="button" className="small-button" data-testid="quest-result-ok" onClick={dismiss}>
        OK
      </button>
    </div>
  )
}

/** How the last quest ended: what it brought home, or how it failed. */
function ResultText({ result }: { result: QuestResult }) {
  if (result.cameHome) return <HomecomingText result={result} />
  if (result.fallenHero) return <>{result.fallenHero} fell on {result.name}, so the quest failed. The party came home with nothing.</>
  return <>Everyone fell on {result.name}. The party came home with nothing.</>
}

/** What a party that came home brought back (coins, experience, maybe an item), and what it changed on the map. */
function HomecomingText({ result }: { result: QuestResult }) {
  return (
    <>
      Back from {result.name} with <strong>{formatMoney(result.copper)}</strong> and{' '}
      <strong>{result.experience} experience</strong> each
      {result.loot && (
        <>
          , plus a <strong>{gearInfo(result.loot).name}</strong> (in the armory stash)
        </>
      )}
      .
      {result.clearedCamp && <> The road to {result.clearedCamp} is clear of bandits.</>}
      {result.helpedVillage && <> Word of your help on the road reached {result.helpedVillage}, which is grateful for a while.</>}
    </>
  )
}

/** Buttons to pick up to MAX_PARTY (8) adventurers for the party, on top of your own character. The order they are picked in doesn't matter. */
function PartyPicker({
  adventurers,
  party,
  onChange,
}: {
  adventurers: Adventurer[]
  party: string[]
  onChange: (party: string[]) => void
}) {
  const isFull = party.length >= MAX_PARTY
  return (
    <>
      <h3 className="section-title">
        Party ({party.length} of {MAX_PARTY}, plus you)
      </h3>
      <p className="shop-detail">Pick who goes.</p>
      <div className="button-row party-picker">
        {adventurers.map((adventurer) => (
          <PickButton
            key={adventurer.id}
            adventurer={adventurer}
            isPicked={party.includes(adventurer.id)}
            partyFull={isFull}
            onToggle={() => onChange(togglePick(party, adventurer.id))}
          />
        ))}
      </div>
    </>
  )
}

/** One adventurer's button in the party picker: pressed in (highlighted) while they're picked. */
function PickButton(props: { adventurer: Adventurer; isPicked: boolean; partyFull: boolean; onToggle: () => void }) {
  const { adventurer, isPicked, partyFull, onToggle } = props
  return (
    <button
      type="button"
      className={classNames('small-button', isPicked && 'small-button-on')}
      aria-pressed={isPicked}
      // A full party can't take more, but you can still take someone out.
      disabled={!isPicked && partyFull}
      onClick={onToggle}
    >
      <HeroPortrait adventurer={adventurer} />
      {adventurer.name} (level {adventurer.level})
    </button>
  )
}

/** The kingdom's supplies, which the party takes with them (what's left comes back after). */
function SuppliesToTake({ game }: { game: Game }) {
  const { supplies } = game.state.map
  return (
    <p className="shop-detail kingdom-supplies">
      The party takes all the kingdom's supplies:{' '}
      <SupplyAmounts supplies={supplies} />
    </p>
  )
}

/** One quest on the board: its name, villain, stops and reward, and a Start button (greyed out until anyone is going). */
function OfferCard({ offer, party, canStart, game }: { offer: QuestOffer; party: string[]; canStart: boolean; game: Game }) {
  const start = () => game.send({ type: 'startQuest', offer: offer.id, party, player: LOCAL_PLAYER })
  return (
    // data-testid is a name for the smoke tests (see smoke/README.md).
    <li className="shop-card" data-testid="quest-offer">
      <div>
        <h3>{capitalize(offer.name)}</h3>
        <p className="shop-detail">
          Villain: <strong>{offer.villain}</strong> · {offer.stops} stops · CR {offer.challengeRating}
        </p>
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
