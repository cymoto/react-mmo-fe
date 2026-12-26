/**
 * The Shipyard (once built):
 * - a card per ship kind it builds, with its picture, numbers, price and build
 *   time, and an Order button (ships are built one at a time, in order),
 * - the build queue with the time left on each,
 * - hiring sailors and riflemen (a price each, pick how many),
 * - the ships in port, each with steppers for its sailors and riflemen (taken
 *   from, or sent back to, the men waiting in port), how many cannons that
 *   crew can fire a turn, and its captain: a hero picked from the roster (n: every
 *   ship needs a captain to sail on a trade trip or defend the port; see port/captains.ts).
 * The rules are in src/port/portActions.ts; this only draws them and sends the choices.
 */
import { useState } from 'react'
import { PLAYER_SHIP_KINDS, SAILOR_PRICE, SAILORS_TO_SAIL, SEA_RIFLEMAN_PRICE, SHIP_KINDS, type ShipKind, type ShipKindInfo } from '../../config/port'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { shipNumbersText } from '../../info/shipEntries'
import { canCaptain } from '../../port/captains'
import type { PortShip } from '../../port/port'
import { NavalStepper } from '../naval/playground/NavalStepper'
import { ReasonNote } from '../shared/ReasonNote'
import { disabledFor } from '../shared/text/disabledFor'
import type { Game } from '../useGame'
import { hireBlockedReason, hirePrice, orderBlockedReason, shipPrice, type CrewRole } from './portButtons'
import { orderStatusText } from './portTimes'
import { ShipKindPicture } from './ShipKindPicture'
import { cannonsPerTurnText, crewLimits } from './shipText'

/** The most of one role the hire stepper goes up to in one go. */
const MOST_HIRED_AT_ONCE = 99

export function ShipyardPanel({ game }: { game: Game }) {
  return (
    <section className="garrison-panel" aria-label="Shipyard">
      <h3>Shipyard</h3>
      <ul className="shop-list">
        {PLAYER_SHIP_KINDS.map((kind) => (
          <ShipKindCard key={kind} game={game} kind={kind} />
        ))}
      </ul>
      <BuildQueue game={game} />
      <HireCrew game={game} />
      <ShipsInPort game={game} />
    </section>
  )
}

/** One kind of ship the Shipyard builds: picture, numbers, room aboard, price, build time and Order. */
function ShipKindCard({ game, kind }: { game: Game; kind: ShipKind }) {
  // Typed as ShipKindInfo so its optional numbers (like buildHours) can be read on any kind.
  const info: ShipKindInfo = SHIP_KINDS[kind]
  const reason = orderBlockedReason(game.state, kind)
  // `now` is the game's own idea of the time (it moves on with every tick), never Date.now() in the rules.
  const order = () => game.send({ type: 'orderShip', kind, now: game.state.lastTickAt, player: LOCAL_PLAYER })
  return (
    <li className="shop-card troop-row">
      <ShipKindPicture kind={kind} />
      <div className="troop-row-text">
        <h3>{info.name}</h3>
        <p className="shop-detail">{shipNumbersText(kind)}</p>
        <p className="shop-detail">
          Room for {info.maxCrew} sailors and {info.maxRiflemen} riflemen
        </p>
        <p className="shop-detail">
          Price: <strong>{formatMoney(shipPrice(kind))}</strong>, built in {info.buildHours ?? 0} hours
        </p>
      </div>
      <div className="troop-row-buttons">
        <button type="button" className="buy-button" onClick={order} {...disabledFor(reason)}>
          Order
        </button>
        <ReasonNote reason={reason} />
      </div>
    </li>
  )
}

/** The ships being built, first one first, with the time left on each. Nothing while none is ordered. */
function BuildQueue({ game }: { game: Game }) {
  const { shipOrders, clock } = game.state.port
  if (shipOrders.length === 0) return null
  return (
    <>
      <h4 className="port-heading">Being built</h4>
      <ul className="port-list">
        {shipOrders.map((order, index) => (
          <li key={`${order.kind}-${order.doneAt}-${index}`}>
            {SHIP_KINDS[order.kind].name}: {orderStatusText(order, clock)}
          </li>
        ))}
      </ul>
    </>
  )
}

/** Hiring sailors and riflemen: how many wait in port, the price each, and a Hire row for each. */
function HireCrew({ game }: { game: Game }) {
  const { sailors, riflemen } = game.state.port
  return (
    <>
      <h4 className="port-heading">Hire crew</h4>
      <p className="shop-detail">
        Waiting in port: <strong>{sailors}</strong> sailors and <strong>{riflemen}</strong> riflemen. A ship needs {SAILORS_TO_SAIL} sailor to sail and 1 more for each cannon it fires a turn.
      </p>
      <HireRow game={game} role="sailor" label="Sailors" price={SAILOR_PRICE} />
      <HireRow game={game} role="rifleman" label="Riflemen" price={SEA_RIFLEMAN_PRICE} />
    </>
  )
}

/** One role to hire: its price each, a stepper for how many, and Hire (greyed out with the reason when the player can't). */
function HireRow({ game, role, label, price }: { game: Game; role: CrewRole; label: string; price: number }) {
  // How many to hire next: screen state only (useState), not saved.
  const [count, setCount] = useState(1)
  const reason = hireBlockedReason(game.state, role, count)
  const hire = () => game.send({ type: 'hirePortCrew', role, count, player: LOCAL_PLAYER })
  return (
    <div className="button-row port-hire-row">
      <span>
        {label} ({formatMoney(price)} each):
      </span>
      <NavalStepper value={count} min={1} max={MOST_HIRED_AT_ONCE} label={`${label} to hire`} onSet={setCount} />
      <button type="button" className="small-button" onClick={hire} {...disabledFor(reason)}>
        Hire for {formatMoney(hirePrice(role, count))}
      </button>
      <ReasonNote reason={reason} />
    </div>
  )
}

/** The ships in port (ships away on a trade trip aren't here), or a note while there are none. */
function ShipsInPort({ game }: { game: Game }) {
  const { ships } = game.state.port
  return (
    <>
      <h4 className="port-heading">Ships in port</h4>
      {ships.length === 0 ? (
        <p className="shop-detail">No ships in port. Order one above.</p>
      ) : (
        <ul className="shop-list">
          {ships.map((ship) => (
            <ShipInPortCard key={ship.id} game={game} ship={ship} />
          ))}
        </ul>
      )}
    </>
  )
}

/**
 * Who captains the ship: "No captain", or one of the heroes who could (on the roster, not your
 * own character, not on a quest, not captaining another ship), and the one captaining it now.
 */
function CaptainPicker({ game, ship }: { game: Game; ship: PortShip }) {
  const { state } = game
  const heroes = state.adventurers.filter((hero) => hero.id === ship.captain || canCaptain(state, hero.id))
  // An empty value stands for no captain (a <select> only holds text).
  const assign = (hero: string) => game.send({ type: 'assignCaptain', ship: ship.id, hero: hero === '' ? null : hero, player: LOCAL_PLAYER })
  return (
    <label className="escort-setting">
      Captain:{' '}
      <select value={ship.captain ?? ''} onChange={(event) => assign(event.target.value)} aria-label={`Captain of ${ship.name}`}>
        <option value="">No captain</option>
        {heroes.map((hero) => (
          <option key={hero.id} value={hero.id}>
            {hero.name}
          </option>
        ))}
      </select>
    </label>
  )
}

/** One ship in port: its picture and name, steppers for its sailors and riflemen, and what that crew can fire. */
function ShipInPortCard({ game, ship }: { game: Game; ship: PortShip }) {
  const most = crewLimits(ship, game.state.port)
  const setAboard = (crew: number, riflemen: number) => game.send({ type: 'crewShip', ship: ship.id, crew, riflemen, player: LOCAL_PLAYER })
  return (
    <li className="shop-card troop-row">
      <ShipKindPicture kind={ship.kind} />
      <div className="troop-row-text">
        <h3>{ship.name}</h3>
        <p className="shop-detail">{shipNumbersText(ship.kind)}</p>
        <p className="shop-detail">{cannonsPerTurnText(ship.kind, ship.crew)}</p>
        {!ship.captain && <p className="shop-detail">Needs a captain to sail on a trip or defend the port.</p>}
      </div>
      <div className="troop-row-buttons">
        <CaptainPicker game={game} ship={ship} />
        <span className="escort-setting">
          Sailors: <NavalStepper value={ship.crew} min={0} max={most.crew} label={`Sailors on ${ship.name}`} onSet={(crew) => setAboard(crew, ship.riflemen)} />
        </span>
        <span className="escort-setting">
          Riflemen: <NavalStepper value={ship.riflemen} min={0} max={most.riflemen} label={`Riflemen on ${ship.name}`} onSet={(riflemen) => setAboard(ship.crew, riflemen)} />
        </span>
      </div>
    </li>
  )
}
