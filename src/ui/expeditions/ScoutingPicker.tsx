/**
 * "Send a scouting party" (n), opened from a card on the Expeditions board: pick 1 to 8 heroes
 * to go on that trip without you, choose how much of each supply they take, see the chance of
 * success change as you go, and send them. No events are played: they come home after a while,
 * the rules roll how it went, and a letter in the mail says what happened.
 *
 * The picks and the slider positions are only screen state (useState): the rules hear about them
 * when Send is pressed. The rules (see scoutingView.ts) say who can use which supply, how much is
 * "enough", the chance, whether the party can go (only a few parties can be out at once, see
 * SCOUTING_PARTIES_AT_ONCE in src/config/scoutingParties.ts), and how long the trip takes.
 */
import { useState } from 'react'
import { LOCAL_PLAYER } from '../../core/actions'
import { RESOURCE_LABELS, type ResourceKind } from '../../map/resources'
import { ResourceIcon } from '../map/ResourceIcon'
import { WhoGoes } from '../quests/PartyPicker'
import { usePartyPicks } from '../quests/usePartyPicks'
import { ReasonNote } from '../shared/ReasonNote'
import type { Game } from '../useGame'
import type { ExpeditionCard } from './expeditionView'
import { canSendScoutingParty, enoughSupplies, scoutingChance, tripTimeOf, usableSupplyKinds } from './scoutingView'
import { chancePercent, suppliesToSend } from './scoutingSupplies'

/** Amounts by resource, as the sliders and the rules use them. */
type Amounts = Partial<Record<ResourceKind, number>>

/** `onSent` closes the picker once the party has gone (the card it was opened from is rerolled). */
export const ScoutingPicker = ({ card, game, onSent }: { card: ExpeditionCard; game: Game; onSent: () => void }) => {
  const { state } = game
  // Who goes: never you, nobody picked at first, and nobody already busy (see quests/usePartyPicks.ts).
  const picks = usePartyPicks(state, { scouting: true })
  // Only the sliders the player has moved; the others sit at "enough" (see scoutingSupplies.ts).
  const [chosen, setChosen] = useState<Amounts>({})
  const party = picks.party
  const usable = usableSupplyKinds(state, party)
  const enough = enoughSupplies(state, card.resource, party)
  const held: Amounts = state.map.supplies
  const supplies = suppliesToSend(usable, enough, held, chosen)
  const canSend = canSendScoutingParty(state, card.resource, party)
  const send = () => {
    game.send({ type: 'sendScoutingParty', resource: card.resource, party, supplies, player: LOCAL_PLAYER })
    onSent()
  }
  return (
    <div className="scouting-picker" data-testid="scouting-picker">
      <p className="shop-detail">Send 1 to 8 heroes on this trip without you. No events: they come home on their own, and a letter says how it went.</p>
      <p className="shop-detail" data-testid="scouting-trip-time">
        {card.stops} stops: <strong>{tripTimeOf(card.stops)}</strong>.
      </p>
      <WhoGoes picks={picks} />
      <SupplySliders kinds={usable} supplies={supplies} enough={enough} held={held} onChange={(kind, amount) => setChosen({ ...chosen, [kind]: amount })} />
      <p className="scouting-chance">
        Chance of success: <strong data-testid="scouting-chance">{party.length > 0 ? chancePercent(scoutingChance(state, { resource: card.resource, party }, supplies)) : '—'}</strong>
      </p>
      <div className="button-row">
        <button type="button" className="buy-button" data-testid="scouting-send" onClick={send} disabled={!canSend.ok}>
          Send them
        </button>
        <ReasonNote reason={canSend.ok ? null : canSend.reason} />
      </div>
    </div>
  )
}

/**
 * A slider for each supply someone in the party can use (kinds nobody can use aren't shown or taken).
 * Each runs from 0 to all the kingdom holds and starts at "enough"; what's not used up comes back.
 */
const SupplySliders = (props: { kinds: readonly ResourceKind[]; supplies: Amounts; enough: Amounts; held: Amounts; onChange: (kind: ResourceKind, amount: number) => void }) => {
  const { kinds, supplies, enough, held, onChange } = props
  if (kinds.length === 0) return <p className="shop-detail">Nobody picked uses any supplies.</p>
  return (
    <>
      <h3 className="section-title">Supplies</h3>
      <p className="shop-detail">Taking enough helps their chance. They only use up what they need, and the rest comes back.</p>
      <ul className="scouting-supplies">
        {kinds.map((kind) => (
          <SupplySlider key={kind} kind={kind} amount={supplies[kind] ?? 0} enough={enough[kind] ?? 0} held={Math.floor(held[kind] ?? 0)} onChange={(amount) => onChange(kind, amount)} />
        ))}
      </ul>
    </>
  )
}

/** One supply's slider (an <input type="range">, which the browser draws as a bar with a knob), with how much is taken and how much is enough. */
const SupplySlider = ({ kind, amount, enough, held, onChange }: { kind: ResourceKind; amount: number; enough: number; held: number; onChange: (amount: number) => void }) => {
  return (
    <li className="scouting-supply" data-testid={`scouting-supply-${kind}`}>
      <label>
        <ResourceIcon kind={kind} /> {RESOURCE_LABELS[kind]}
        <input type="range" min={0} max={held} step={1} value={amount} onChange={(event) => onChange(Number(event.target.value))} />
      </label>
      <span className="shop-detail">
        {amount} of {held} · enough: {enough}
      </span>
    </li>
  )
}
