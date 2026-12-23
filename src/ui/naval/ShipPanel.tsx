/**
 * The panel beside the board for the clicked ship: its hull, crew and
 * riflemen bars, and (for your own ship) its orders: the facing to end on
 * when the course allows more than one, Fire port, Fire starboard, Rifles and
 * Board. A greyed-out button has no target in reach (or was used this turn).
 */
import { countOf, riflemenCount } from '../../naval/words'
import { CANNONS_PER_SIDE, MAX_CREW, MAX_RIFLEMEN } from '../../config/naval'
import type { Facing } from '../../naval/facing'
import { workingCannons, type Broadside, type Ship } from '../../naval/ships'
import type { ShipOptions } from '../../naval/shipOptions'
import { classNames } from '../classNames'

/** The orders that need a target. */
export type Order = Broadside | 'rifles' | 'board'

interface ShipPanelProps {
  ship: Ship
  /** The ship's orders, or null for an enemy ship (nothing to order). */
  options: ShipOptions | null
  aim: Order | null
  busy: boolean
  /** The facings to pick from for the tile picked to sail to (empty when there's no choice to make). */
  facings: Facing[]
  onFacing: (facing: Facing) => void
  onOrder: (order: Order) => void
  onCancelAim: () => void
}

export function ShipPanel({ ship, options, aim, busy, facings, onFacing, onOrder, onCancelAim }: ShipPanelProps) {
  return (
    <section className={classNames('naval-panel', `naval-panel-${ship.side}`)} aria-label={`${ship.name}'s orders`}>
      <h4>
        {ship.name} <span className="shop-detail">({ship.side === 'player' ? 'yours' : 'enemy'}, facing {ship.facing})</span>
      </h4>
      <ShipBars ship={ship} />
      {options && facings.length > 0 && <FacingPicker facings={facings} onFacing={onFacing} />}
      {options && <OrderButtons ship={ship} options={options} aim={aim} busy={busy} onOrder={onOrder} />}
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

/** Hull, crew (and how many cannons that works) and riflemen, each as a bar. */
export function ShipBars({ ship }: { ship: Ship }) {
  return (
    <div className="naval-bars">
      <Bar label="Hull" value={ship.hull} max={ship.maxHull} kind="hull" />
      <Bar label={`Crew (${workingCannons(ship)} of ${CANNONS_PER_SIDE} cannons a side)`} value={ship.crew} max={Math.max(ship.crew, MAX_CREW)} kind="crew" />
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

/** "Arrive facing": one button per way the ship can end up pointing on the picked tile. */
function FacingPicker({ facings, onFacing }: { facings: Facing[]; onFacing: (facing: Facing) => void }) {
  return (
    <div className="button-row" role="group" aria-label="Arrive facing">
      <span className="shop-detail">Arrive facing:</span>
      {facings.map((facing) => (
        <button key={facing} type="button" className="small-button" onClick={() => onFacing(facing)}>
          {FACING_ARROWS[facing]} {facing}
        </button>
      ))}
    </div>
  )
}

const FACING_ARROWS: Record<Facing, string> = { up: '↑', down: '↓', left: '←', right: '→' }

/** The four orders. Each is greyed out when it has no target now. */
function OrderButtons({ ship, options, aim, busy, onOrder }: { ship: Ship; options: ShipOptions; aim: Order | null; busy: boolean; onOrder: (order: Order) => void }) {
  const best = options.board.reduce((highest, option) => Math.max(highest, option.chance), 0)
  const orders: { order: Order; label: string; targets: number }[] = [
    { order: 'port', label: `Fire port (left side, ${countOf(workingCannons(ship), 'cannon', 'cannons')})`, targets: options.port.length },
    { order: 'starboard', label: `Fire starboard (right side, ${countOf(workingCannons(ship), 'cannon', 'cannons')})`, targets: options.starboard.length },
    { order: 'rifles', label: `Rifles (${riflemenCount(ship.riflemen)})`, targets: options.rifles.length },
    { order: 'board', label: options.board.length > 0 ? `Board (${Math.round(best * 100)}% chance)` : 'Board', targets: options.board.length },
  ]
  return (
    <div className="naval-orders">
      {orders.map(({ order, label, targets }) => (
        <button
          key={order}
          type="button"
          className={classNames('small-button', aim === order && 'small-button-on')}
          disabled={busy || targets === 0}
          onClick={() => onOrder(order)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
