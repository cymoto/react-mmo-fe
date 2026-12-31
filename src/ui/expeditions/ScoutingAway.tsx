/**
 * The scouting parties out right now, on the Expeditions tab: what each went for, who went,
 * their chance, and a countdown to when they're home (the rules roll how it went then, and a
 * letter comes in the mail). The countdown runs on the game's clock (state.lastTickAt), which
 * moves on with every tick, so it ticks down while the page is open.
 */
import type { GameState } from '../../core/gameState'
import { findAdventurer } from '../../heroes/adventurers'
import { RESOURCE_LABELS } from '../../map/resources'
import { ResourceIcon } from '../map/ResourceIcon'
import { clockCountdown } from '../shared/text/countdowns'
import { riskWords } from './expeditionWords'
import { partiesOnTheRoad, type ScoutingParty } from './scoutingView'
import { chancePercent } from './scoutingSupplies'

/** Nothing at all while no party is out. */
export const ScoutingAway = ({ state }: { state: GameState }) => {
  const parties = partiesOnTheRoad(state)
  if (parties.length === 0) return null
  return (
    <>
      <h3 className="section-title">Scouting parties out</h3>
      <ul className="scouting-away" data-testid="scouting-away">
        {parties.map((party) => (
          <PartyOnTheRoad key={party.id} party={party} state={state} />
        ))}
      </ul>
    </>
  )
}

/** One party out: like "[arrow] Arrows · Medium risk · 3 stops · Ada, Brom · 62% · back in 12:30". */
const PartyOnTheRoad = ({ party, state }: { party: ScoutingParty; state: GameState }) => {
  return (
    <li className="scouting-away-party" data-testid="scouting-away-party">
      <ResourceIcon kind={party.resource} /> <strong>{RESOURCE_LABELS[party.resource]}</strong> · {riskWords(party.risk)} · {party.stops} stops · {heroNames(state, party.party)} · {chancePercent(party.chance)} chance · back in{' '}
      <strong data-testid="scouting-countdown">{clockCountdown(party.returnsAt - state.lastTickAt)}</strong>
    </li>
  )
}

/** The party's names, like "Ada, Brom" (anyone no longer on the roster is skipped). */
const heroNames = (state: GameState, ids: readonly string[]): string => {
  return ids.map((id) => findAdventurer(state.adventurers, id)?.name).filter(Boolean).join(', ')
}
