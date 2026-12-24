/**
 * The sea battle screen: the board, the picked ship's panel (its bars and
 * orders), End turn and the log.
 *
 * How to play: click one of your ships. The tiles it can sail to light up,
 * and a gold arrow (the same as on the battle grid) follows the mouse to show
 * its course: moving back over the arrow shortens it, moving one tile on
 * stretches it, anything else takes the shortest course. Click a tile to sail
 * along the arrow (or the shortest course, if the arrow doesn't end there).
 * The ship ends facing the way of its last step. Then use the order buttons: Fire port, Fire
 * starboard, Rifles, Board. With one target the order goes straight away;
 * with several, the targets light up red and you click one. End turn lets
 * the enemy fleet sail and fire.
 *
 * After each order the screen plays back what happened (battle.events): the
 * cannonballs, the rifle card or the boarding, one after another. Clicks wait
 * until the playback is over.
 */
import { useState } from 'react'
import { sameTile, tileKey, type Tile } from '../../battle/grid'
import type { NavalEvent } from '../../naval/events'
import { reachableTiles } from '../../naval/movement'
import { findShip, shipAt, type NavalBattle } from '../../naval/navalBattle'
import type { Ship } from '../../naval/ships'
import { shipOptions, type ShipOptions } from '../../naval/shipOptions'
import { EventPlayback } from './EventPlayback'
import { SeaBoard } from './SeaBoard'
import { ShipPanel, type Order } from './ShipPanel'
// TEMPORARY: from the stub until the new rules land (then from '../../naval/movement' and '../../naval/commands').
import { nextShipArrow, shipReachable, type NavalCommand } from './shipArrowStub'

interface NavalBattleViewProps {
  battle: NavalBattle
  /** Runs an order; hands back the new battle (the same one when nothing happened). */
  send: (command: NavalCommand) => NavalBattle | null
}

export function NavalBattleView({ battle, send }: NavalBattleViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // The order waiting for a target to be clicked (when it has more than one).
  const [aim, setAim] = useState<Order | null>(null)
  // The gold arrow: the course the picked ship would sail, starting on its tile.
  const [arrow, setArrow] = useState<Tile[]>([])
  // What's being played back now: the last order's events, first one showing.
  const [playing, setPlaying] = useState<NavalEvent[]>([])

  const selected = selectedId ? findShip(battle, selectedId) : undefined
  const mine = selected?.side === 'player' ? selected : undefined
  const options = mine ? shipOptions(battle, mine) : null
  const busy = playing.length > 0 || battle.result !== null

  const run = (command: NavalCommand) => {
    const next = send(command)
    if (next && next !== battle) setPlaying(next.events)
    setAim(null)
    setArrow([])
  }

  // The arrow only shows while one of your ships is picked and no order is being aimed.
  const steering = mine && !aim && !busy ? mine : undefined

  /** The mouse moved onto a tile: grow, shrink or redraw the arrow toward it. */
  const hoverTile = (tile: Tile) => {
    if (!steering) return
    setArrow(nextShipArrow(battle, steering, arrowStartingOn(arrow, steering), tile))
  }

  /** Sails along the arrow if it ends on the tile, else along the shortest course there (if there is one). */
  const sailTo = (ship: Ship, tile: Tile) => {
    const current = arrowStartingOn(arrow, ship)
    const path = sameTile(current[current.length - 1], tile) ? current : shipReachable(battle, ship).get(tileKey(tile))
    if (path && path.length > 1) run({ kind: 'move', shipId: ship.id, path })
  }

  /** An order button: fire straight away at the only target, or light up the targets to pick from. */
  const giveOrder = (order: Order) => {
    if (!mine || !options) return
    const targets = targetsFor(options, order)
    if (targets.length === 1) runOrder(mine, order, targets[0])
    else setAim(order)
  }

  const runOrder = (ship: Ship, order: Order, target: Ship) => {
    if (order === 'rifles') run({ kind: 'rifles', shipId: ship.id, targetId: target.id })
    else if (order === 'board') run({ kind: 'board', shipId: ship.id, targetId: target.id })
    else run({ kind: 'broadside', shipId: ship.id, side: order, targetId: target.id })
  }

  const clickTile = (tile: Tile) => {
    if (busy) return
    const ship = shipAt(battle, tile)
    const targets = mine && options && aim ? targetsFor(options, aim) : []
    if (mine && aim && ship && targets.includes(ship)) return runOrder(mine, aim, ship)
    if (ship) return pick(ship.id)
    if (steering) sailTo(steering, tile)
  }

  const pick = (id: string) => {
    setSelectedId(id)
    setAim(null)
    setArrow([])
  }

  const endTurn = () => {
    setSelectedId(null)
    run({ kind: 'endTurn' })
  }

  return (
    <div className="naval-battle">
      <p className="naval-turn">
        Turn {battle.turn}
        {battle.result === 'won' && <strong> — Victory! Every enemy ship is sunk or taken.</strong>}
        {battle.result === 'lost' && <strong> — Defeat. Your fleet is gone.</strong>}
      </p>
      <div className="naval-field">
        <SeaBoard
          battle={battle}
          selectedId={selectedId}
          reachable={mine && !aim ? reachableTiles(battle, mine) : []}
          targets={mine && options && aim ? targetsFor(options, aim) : []}
          band={mine && (aim === 'port' || aim === 'starboard') ? { ship: mine, side: aim } : null}
          arrow={steering ? arrow : []}
          onTile={clickTile}
          onHover={hoverTile}
        >
          {playing.length > 0 && <EventPlayback key={playing.length} event={playing[0]} sea={battle.sea} onDone={() => setPlaying(playing.slice(1))} />}
        </SeaBoard>
        <div className="naval-side">
          {selected ? (
            <ShipPanel
              ship={selected}
              options={options}
              aim={aim}
              busy={busy}
              onOrder={giveOrder}
              onCancelAim={() => setAim(null)}
            />
          ) : (
            <p className="shop-detail">Click one of your ships (teal flag) to give it orders, or an enemy ship (red flag) to see it.</p>
          )}
          <div className="button-row">
            <button type="button" className="buy-button" disabled={busy} onClick={endTurn}>
              End turn
            </button>
          </div>
        </div>
      </div>
      <NavalLog lines={battle.log} />
    </div>
  )
}

/** The arrow if it starts on the ship's tile; otherwise (a new ship, or it has sailed) a fresh arrow at its bow. */
function arrowStartingOn(arrow: Tile[], ship: Ship): Tile[] {
  return arrow.length > 0 && sameTile(arrow[0], ship.tile) ? arrow : [ship.tile]
}

/** The targets for an order, from the ship's options. */
function targetsFor(options: ShipOptions, order: Order): Ship[] {
  return order === 'board' ? options.board.map((option) => option.ship) : options[order]
}

/** The last few lines of what happened, newest first. */
function NavalLog({ lines }: { lines: string[] }) {
  const newest = lines.slice(-10).reverse()
  return (
    <ol className="naval-log" aria-label="Battle log">
      {newest.map((line, index) => (
        <li key={lines.length - index}>{line}</li>
      ))}
    </ol>
  )
}
