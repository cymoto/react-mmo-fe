/**
 * The Merchant Corps (once built):
 * - "Go trade": pick how much of each resource to send (up to what the kingdom
 *   has), tick the ships in port to carry it (each needs a sailor aboard), see the
 *   pirate danger, and send it. It comes back TRADE_RETURN_SHARE times over after
 *   TRADE_TRIP_HOURS, unless pirates take it.
 * - The trips at sea: their ships, cargo and time left, or that pirates stopped them.
 * The rules are in src/port/portActions.ts and tradeTrips.ts.
 */
import { useState } from 'react'
import { SAILORS_TO_SAIL, SEA_FIGHT_EVERY_HOURS, TRADE_RETURN_SHARE, TRADE_TRIP_HOURS } from '../../config/port'
import { LOCAL_PLAYER } from '../../core/actions'
import type { GameState } from '../../core/gameState'
import { formatMoney, moneyToNumber } from '../../economy/money'
import { RESOURCE_KINDS, RESOURCE_LABELS, type ResourceKind } from '../../map/resources'
import { cargoFrom } from '../../port/cargo'
import { shipNames, type PortShip } from '../../port/port'
import { captainCanSail } from '../../port/captains'
import { captainText } from './shipText'
import type { TradeTrip } from '../../port/tradeTrips'
import { CarriedAmounts } from '../map/HeldAmounts'
import { ResourceIcon } from '../map/ResourceIcon'
import { ReasonNote } from '../shared/ReasonNote'
import { classNames } from '../shared/classNames'
import { disabledFor } from '../shared/text/disabledFor'
import type { Game } from '../useGame'
import { tradeBlockedReason } from './portButtons'
import { tripStatusText } from './portTimes'
import { dangerText, tripDanger } from './tripDanger'

export const MerchantCorpsPanel = ({ game }: { game: Game }) => {
  return (
    <section className="garrison-panel" aria-label="Merchant Corps">
      <h3>Merchant Corps</h3>
      <TradeForm game={game} />
      <TripsAtSea game={game} />
    </section>
  )
}

/**
 * How much of a resource the kingdom has to send: the player's copper, or the kingdom's supplies.
 * Cargo is counted in plain numbers, so a huge wallet offers at most about 90 citrine of copper (see moneyToNumber).
 */
const available = (state: GameState, kind: ResourceKind): number => {
  return kind === 'copper' ? moneyToNumber(state.copper) : state.map.supplies[kind]
}

/** Picking the cargo and the ships, the danger, and Go trade. What's picked is screen state only, until it's sent. */
const TradeForm = ({ game }: { game: Game }) => {
  const { state } = game
  const [amounts, setAmounts] = useState<Partial<Record<ResourceKind, number>>>({})
  const [picked, setPicked] = useState<string[]>([])
  const cargo = cargoFrom(amounts)
  // A picked ship that has left port (or sunk in a raid) no longer counts.
  const ships = state.port.ships.filter((ship) => picked.includes(ship.id))
  const shipIds = ships.map((ship) => ship.id)
  const reason = tradeBlockedReason(state, cargo, shipIds)
  const goTrade = () => {
    game.send({ type: 'startTradeTrip', cargo, ships: shipIds, now: state.lastTickAt, player: LOCAL_PLAYER })
    setAmounts({})
    setPicked([])
  }
  const toggleShip = (id: string) => setPicked(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id])
  return (
    <>
      <h4 className="port-heading">Go trade</h4>
      <p className="shop-detail">
        A trip takes {TRADE_TRIP_HOURS} hours and brings back {TRADE_RETURN_SHARE} times what it carried. Pirates may come every {SEA_FIGHT_EVERY_HOURS} hour; the richer the cargo, the more of them.
      </p>
      <fieldset className="stockpile">
        <legend>Cargo</legend>
        {RESOURCE_KINDS.map((kind) => (
          <CargoInput key={kind} kind={kind} amount={cargo[kind]} most={available(state, kind)} onSet={(amount) => setAmounts({ ...amounts, [kind]: amount })} />
        ))}
      </fieldset>
      <ShipPicker state={state} picked={shipIds} onToggle={toggleShip} />
      <p className="shop-detail">{dangerText(tripDanger(cargo, ships))}</p>
      <div className="button-row">
        <button type="button" className="buy-button" onClick={goTrade} {...disabledFor(reason)}>
          Go trade
        </button>
        <ReasonNote reason={reason} />
      </div>
    </>
  )
}

/** How much of one resource to send, from 0 up to what the kingdom has. Copper also shows as coins. */
const CargoInput = ({ kind, amount, most, onSet }: { kind: ResourceKind; amount: number; most: number; onSet: (amount: number) => void }) => {
  // Keeps a typed number whole and between 0 and what the kingdom has.
  const set = (typed: number) => onSet(Math.min(Math.floor(most), Math.max(0, Math.floor(typed) || 0)))
  const has = kind === 'copper' ? formatMoney(most) : Math.floor(most)
  return (
    <label>
      <ResourceIcon kind={kind} /> {RESOURCE_LABELS[kind]} <span className="shop-detail">(have {has})</span>
      <input type="number" min={0} max={Math.floor(most)} step={1} value={amount} onChange={(event) => set(Number(event.target.value))} />
    </label>
  )
}

/**
 * A tick box per ship in port, with its captain. A ship with no sailor aboard, or whose hero
 * captain is away on a quest, can't sail, so its box is greyed out with why. (A ship with no hero
 * sails with the default captain.)
 */
const ShipPicker = ({ state, picked, onToggle }: { state: GameState; picked: string[]; onToggle: (id: string) => void }) => {
  const ships = state.port.ships
  if (ships.length === 0) return <p className="shop-detail">No ships in port to send. The Shipyard builds them.</p>
  return (
    <fieldset className="port-ship-picker">
      <legend>Ships to send</legend>
      {ships.map((ship) => {
        const why = cantSailReason(state, ship)
        return (
          <label key={ship.id} className={classNames(why !== null && 'port-cant-sail')}>
            <input type="checkbox" checked={picked.includes(ship.id)} disabled={why !== null} onChange={() => onToggle(ship.id)} />
            {ship.name} ({ship.crew} sailors, {ship.riflemen} riflemen, {captainText(state, ship)}){why && `: ${why}`}
          </label>
        )
      })}
    </fieldset>
  )
}

/** Why a ship can't go on a trade trip, or null when it can. */
const cantSailReason = (state: GameState, ship: PortShip): string | null => {
  if (ship.crew < SAILORS_TO_SAIL) return 'needs a sailor'
  // A ship with no hero sails with the default captain, so only a hero captain away can stop it.
  if (!captainCanSail(state, ship)) return 'its captain is away on a quest'
  return null
}

/** The trips at sea, or nothing while none is out. */
const TripsAtSea = ({ game }: { game: Game }) => {
  const { trips, clock } = game.state.port
  if (trips.length === 0) return null
  return (
    <>
      <h4 className="port-heading">At sea</h4>
      <ul className="port-list">
        {trips.map((trip) => (
          <TripLine key={trip.id} trip={trip} clock={clock} />
        ))}
      </ul>
    </>
  )
}

/** One trip: its ships, its cargo and when it's home (in red while pirates hold it at sea). */
const TripLine = ({ trip, clock }: { trip: TradeTrip; clock: number }) => {
  return (
    <li>
      <strong>{shipNames(trip.ships)}</strong> carrying <CarriedAmounts load={trip.cargo} />{' '}
      <span className={classNames(trip.frozenAt !== null && 'under-attack')}>{tripStatusText(trip, clock)}</span>
      {trip.frozenAt !== null && <span className="shop-detail"> Fight them from your Mail.</span>}
    </li>
  )
}
