/**
 * The sea battle screen: the board, the picked ship's panel (its bars and
 * orders), End turn and the log.
 *
 * How to play: click one of your ships. The tiles it can sail to with its
 * moves left light up, and a gold arrow follows the mouse tile by tile to
 * show its course: moving back over the arrow shortens it, moving on
 * stretches it (so you can draw a loop and end up straight ahead but facing
 * up or down), and a tile you skipped past is filled in by the shortest way
 * on. Click the arrow's end to sail there. The ship ends facing the way of its
 * last step. A ship has its kind's moves a turn and can split them up: sail a bit, use
 * an order (Fire port, Fire starboard, Rifles, Board), sail on, fire the
 * other side, and so on, until it runs out or you press Done with this ship.
 * Each gun fires once a turn; boarding ends the ship's turn. With one target an
 * order goes straight away; with several, the targets light up red and you
 * click one. End turn lets the enemy fleet sail and fire.
 *
 * After each order the screen plays back what happened (battle.events): the
 * cannonballs, the rifle card or the boarding, one after another. Clicks wait
 * until the playback is over.
 */
import type { NavalCommand } from '../../naval/commands'
import type { NavalBattle } from '../../naval/navalBattle'
import { EventPlayback } from './EventPlayback'
import { SeaBoard } from './SeaBoard'
import { ShipPanel } from './ShipPanel'
import { useKnockedOutWalls } from './useKnockedOutWalls'
import { useNavalControls } from './useNavalControls'

interface NavalBattleViewProps {
  battle: NavalBattle
  /** Runs an order; hands back the new battle (the same one when nothing happened). */
  send: (command: NavalCommand) => NavalBattle | null
}

export function NavalBattleView({ battle, send }: NavalBattleViewProps) {
  // What's picked, aimed and playing, and what each click does (see useNavalControls.ts).
  const controls = useNavalControls(battle, send)
  const playing = controls.playing
  // At a port raid: the wall cannons knocked out so far, drawn broken on the beach wall.
  const knockedOut = useKnockedOutWalls(battle)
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
          selectedId={controls.selectedId}
          reachable={controls.reachable}
          targets={controls.targets}
          band={controls.band}
          arrow={controls.arrow}
          onTile={controls.clickTile}
          onHover={controls.hoverTile}
          knockedOut={knockedOut}
        >
          {playing.length > 0 && <EventPlayback key={playing.length} event={playing[0]} sea={battle.sea} onDone={controls.nextEvent} />}
        </SeaBoard>
        <div className="naval-side">
          {controls.selected ? (
            <ShipPanel
              ship={controls.selected}
              options={controls.options}
              aim={controls.aim}
              busy={controls.busy}
              onOrder={controls.giveOrder}
              onCancelAim={controls.cancelAim}
              onFinish={controls.finishShip}
            />
          ) : (
            <p className="shop-detail">Click one of your ships (teal flag) to give it orders, or an enemy ship (red flag) to see it.</p>
          )}
          <div className="button-row">
            <button type="button" className="buy-button" disabled={controls.busy} onClick={controls.endTurn}>
              End turn
            </button>
          </div>
        </div>
      </div>
      <NavalLog lines={battle.log} />
    </div>
  )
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
