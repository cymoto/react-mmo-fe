/**
 * The panel beside the board for the clicked ship: its hull, crew and
 * riflemen bars, and (for your own ship) how many moves it has left and its
 * orders: Fire port, Fire starboard, Rifles, Board and Done. A ship can sail,
 * fire, and sail on in any order until it runs out, so the panel stays up
 * after each order. A greyed-out button has no target in reach (or was used
 * this turn). Done ends that ship's turn early.
 */
import { countOf, riflemenCount } from '../../naval/words'
import { MAX_CREW, MAX_RIFLEMEN } from '../../config/naval'
import { cannonsOnSide, cannonsReady, cannonsReadyOn, movesLeft, shipMove, type Broadside, type Ship } from '../../naval/ships'
import type { ShipOptions } from '../../naval/shipOptions'
import { classNames } from '../shared/classNames'

/** The orders that need a target. */
export type Order = Broadside | 'rifles' | 'board'

interface ShipPanelProps {
  ship: Ship
  /** The ship's orders, or null for an enemy ship (nothing to order). */
  options: ShipOptions | null
  aim: Order | null
  busy: boolean
  onOrder: (order: Order) => void
  onCancelAim: () => void
  /** The Done button: this ship is finished for the turn. */
  onFinish: () => void
}

export function ShipPanel({ ship, options, aim, busy, onOrder, onCancelAim, onFinish }: ShipPanelProps) {
  return (
    <section className={classNames('naval-panel', `naval-panel-${ship.side}`)} aria-label={`${ship.name}'s orders`}>
      <h4>
        {ship.name} <span className="shop-detail">({ship.side === 'player' ? 'yours' : 'enemy'}, facing {ship.facing})</span>
      </h4>
      <ShipBars ship={ship} />
      {options && <TurnLeft ship={ship} options={options} />}
      {options && <OrderButtons ship={ship} options={options} aim={aim} busy={busy} onOrder={onOrder} onFinish={onFinish} />}
      {aim && (
        <p className="shop-detail">
          Click a target outlined in red.{' '}
          <button type="button" className="small-button" onClick={onCancelAim}>
            Cancel
          </button>
        </p>
      )}
    </section>
  )
}

/** Hull, crew (and how many more cannons it can fire this turn: one sailor steers, each cannon takes one more) and riflemen, each as a bar. */
export function ShipBars({ ship }: { ship: Ship }) {
  return (
    <div className="naval-bars">
      <Bar label="Hull" value={ship.hull} max={ship.maxHull} kind="hull" />
      <Bar label={`Crew (${cannonsReadyOn(ship, ['port', 'starboard'])} of ${cannonsOnSide(ship, 'port') + cannonsOnSide(ship, 'starboard')} cannons can fire)`} value={ship.crew} max={Math.max(ship.crew, MAX_CREW)} kind="crew" />
      <Bar label="Riflemen" value={ship.riflemen} max={Math.max(ship.riflemen, MAX_RIFLEMEN)} kind="riflemen" />
    </div>
  )
}

function Bar({ label, value, max, kind }: { label: string; value: number; max: number; kind: string }) {
  return (
    <div className="naval-bar-row">
      <span>
        {label}: <strong>{value}</strong>
      </span>
      <span className={`naval-bar naval-bar-${kind}`}>
        <span style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }} />
      </span>
    </div>
  )
}

/** What's left of this ship's turn: its moves, or that it's done. */
function TurnLeft({ ship, options }: { ship: Ship; options: ShipOptions }) {
  if (ship.done) return <p className="shop-detail">Done for this turn.</p>
  const moves = options.canMove ? movesLeft(ship) : 0
  return (
    <p className="shop-detail">
      Moves left: <strong>{moves}</strong> of {shipMove(ship)}. Sail, fire, and sail on in any order.
    </p>
  )
}

/** A gun's button label, with "fired" once it has fired this turn. */
function gunLabel(label: string, fired: boolean): string {
  return fired ? `${label} (fired)` : label
}

/** The four orders and Done. Each order is greyed out when it has no target now. */
function OrderButtons({ ship, options, aim, busy, onOrder, onFinish }: { ship: Ship; options: ShipOptions; aim: Order | null; busy: boolean; onOrder: (order: Order) => void; onFinish: () => void }) {
  const orders: { order: Order; label: string; targets: number }[] = [
    { order: 'port', label: gunLabel(`Fire port (left side, ${countOf(cannonsReady(ship, 'port'), 'cannon', 'cannons')})`, ship.firedPort), targets: options.port.length },
    { order: 'starboard', label: gunLabel(`Fire starboard (right side, ${countOf(cannonsReady(ship, 'starboard'), 'cannon', 'cannons')})`, ship.firedStarboard), targets: options.starboard.length },
    { order: 'rifles', label: gunLabel(`Rifles (${riflemenCount(ship.riflemen)})`, ship.riflesFired), targets: options.rifles.length },
    // Boarding starts a fight on the enemy's deck (riflemen and captain go over), so it shows no odds.
    { order: 'board', label: options.board.length > 0 ? 'Board (fight on their deck)' : 'Board', targets: options.board.length },
  ]
  return (
    <div className="naval-orders">
      {orders.map(({ order, label, targets }) => (
        <button
          key={order}
          type="button"
          className={classNames('small-button', aim === order && 'small-button-on')}
          // A name for the smoke tests (see smoke/README.md), like "ship-order-board".
          data-testid={`ship-order-${order}`}
          disabled={busy || targets === 0}
          onClick={() => onOrder(order)}
        >
          {label}
        </button>
      ))}
      <button type="button" className="small-button" data-testid="ship-done" disabled={busy || ship.done} onClick={onFinish}>
        Done with this ship
      </button>
    </div>
  )
}
