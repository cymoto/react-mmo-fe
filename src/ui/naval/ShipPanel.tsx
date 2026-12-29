/**
 * The panel under the sea for the clicked ship (yours or an enemy's): its name, which way it
 * faces, its hull, crew and riflemen bars, and (for your own ship) how many moves it has left.
 * Its orders are in the action popup beside it on the board (NavalActionPopup.tsx).
 */
import { MAX_CREW, MAX_RIFLEMEN } from '../../config/naval'
import { cannonsOnSide, cannonsReadyOn, movesLeft, shipMove, type Ship } from '../../naval/ships'
import type { ShipOptions } from '../../naval/shipOptions'
import { classNames } from '../shared/classNames'

interface ShipPanelProps {
  ship: Ship
  /** The ship's options (for its moves left), or null for an enemy ship. */
  options: ShipOptions | null
}

export const ShipPanel = ({ ship, options }: ShipPanelProps) => {
  return (
    <section className={classNames('naval-panel', `naval-panel-${ship.side}`)} aria-label={`${ship.name}'s details`}>
      <h4>
        {ship.name} <span className="shop-detail">({ship.side === 'player' ? 'yours' : 'enemy'}, facing {ship.facing})</span>
      </h4>
      <ShipBars ship={ship} />
      {options && <TurnLeft ship={ship} options={options} />}
    </section>
  )
}

/** Hull, crew (and how many more cannons it can fire this turn: one sailor steers, each cannon takes one more) and riflemen, each as a bar. */
export const ShipBars = ({ ship }: { ship: Ship }) => {
  return (
    <div className="naval-bars">
      <Bar label="Hull" value={ship.hull} max={ship.maxHull} kind="hull" />
      <Bar label={`Crew (${cannonsReadyOn(ship, ['port', 'starboard'])} of ${cannonsOnSide(ship, 'port') + cannonsOnSide(ship, 'starboard')} cannons can fire)`} value={ship.crew} max={Math.max(ship.crew, MAX_CREW)} kind="crew" />
      <Bar label="Riflemen" value={ship.riflemen} max={Math.max(ship.riflemen, MAX_RIFLEMEN)} kind="riflemen" />
    </div>
  )
}

const Bar = ({ label, value, max, kind }: { label: string; value: number; max: number; kind: string }) => {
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
const TurnLeft = ({ ship, options }: { ship: Ship; options: ShipOptions }) => {
  if (ship.done) return <p className="shop-detail">Done for this turn.</p>
  const moves = options.canMove ? movesLeft(ship) : 0
  return (
    <p className="shop-detail">
      Moves left: <strong>{moves}</strong> of {shipMove(ship)}. Sail, fire, and sail on in any order.
    </p>
  )
}
