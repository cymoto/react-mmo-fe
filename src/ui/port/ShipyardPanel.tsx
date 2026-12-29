/**
 * The Shipyard (once built):
 * - a card per ship kind it builds, with its picture, numbers, price and build
 *   time, and an Order button (ships are built one at a time, in order),
 * - the build queue with the time left on each,
 * - hiring sailors and riflemen (a price each, pick how many; HireCrew.tsx),
 * - the ships in port, each with steppers for its sailors and riflemen (taken
 *   from, or sent back to, the men waiting in port), how many cannons that
 *   crew can fire a turn, and its captain: a hero picked from the roster, or with none the
 *   default captain, a naval officer weaker than a hero (see port/captains.ts). They're in ShipsInPort.tsx.
 * The rules are in src/port/portActions.ts; this only draws them and sends the choices.
 */
import { PLAYER_SHIP_KINDS, SHIP_KINDS, type ShipKind, type ShipKindInfo } from '../../config/port'
import { LOCAL_PLAYER } from '../../core/actions'
import { formatMoney } from '../../economy/money'
import { shipNumbersText } from '../../info/shipEntries'
import { ReasonNote } from '../shared/ReasonNote'
import { disabledFor } from '../shared/text/disabledFor'
import type { Game } from '../useGame'
import { HireCrew } from './HireCrew'
import { orderBlockedReason, shipPrice } from './portButtons'
import { orderStatusText } from './portTimes'
import { ShipKindPicture } from './ShipKindPicture'
import { ShipsInPort } from './ShipsInPort'

export const ShipyardPanel = ({ game }: { game: Game }) => {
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
const ShipKindCard = ({ game, kind }: { game: Game; kind: ShipKind }) => {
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
const BuildQueue = ({ game }: { game: Game }) => {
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
