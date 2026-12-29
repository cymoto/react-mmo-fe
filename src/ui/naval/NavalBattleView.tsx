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
 * After each order the screen plays back what happened (battle.events): a ship
 * gliding along its course tile by tile (yours, and every pirate ship in the enemy
 * turn), the cannonballs, the rifle card or the boarding, one after another. Clicks
 * wait until the playback is over.
 *
 * Boarding starts a fight on the boarded ship's deck (see src/naval/boarding.ts).
 * Once the playback is over, the deck's grid battle (`deckView`, the battle screen
 * of src/ui/battle/BattleView.tsx) shows instead of the sea until the fight on deck
 * is won or lost; then the sea comes back and the boarding's end plays.
 */
import type { ReactNode } from 'react'
import type { Battle } from '../../battle/battleState'
import type { NavalCommand } from '../../naval/commands'
import type { NavalBattle } from '../../naval/navalBattle'
import { EventPlayback } from './playback/EventPlayback'
import { battleAsShown } from './playback/shipsAsShown'
import { SeaBoard } from './board/SeaBoard'
import { ShipPanel } from './ShipPanel'
import { useKnockedOutWalls } from './board/useKnockedOutWalls'
import { useNavalControls, type NavalControls } from './useNavalControls'

interface NavalBattleViewProps {
  battle: NavalBattle
  /** Runs an order; hands back the new battle (the same one when nothing happened). */
  send: (command: NavalCommand) => NavalBattle | null
  /** Draws the fight on deck while a ship is being boarded (the grid battle screen, sending to the right battle). */
  deckView: (deck: Battle) => ReactNode
}

export function NavalBattleView({ battle, send, deckView }: NavalBattleViewProps) {
  // What's picked, aimed and playing, and what each click does (see useNavalControls.ts).
  const controls = useNavalControls(battle, send)
  const playing = controls.playing
  // At a port raid: the wall cannons knocked out so far, drawn broken on the beach wall.
  const knockedOut = useKnockedOutWalls(battle)
  // The fight on deck shows once what led up to it has played.
  if (battle.boarding && playing.length === 0) return <DeckFight battle={battle} deck={deckView(battle.boarding.battle)} />
  return (
    <div className="naval-battle">
      {/* data-testid and data-turn are for the smoke tests (see smoke/README.md), like the others in this file. */}
      <p className="naval-turn" data-testid="naval-turn" data-turn={battle.turn}>
        Turn {battle.turn}
        {battle.result === 'won' && <strong> — Victory! Every enemy ship is sunk or taken.</strong>}
        {battle.result === 'lost' && <strong> — Defeat. Your fleet is gone.</strong>}
      </p>
      <div className="naval-field" data-testid="naval-field" data-busy={controls.busy}>
        <SeaBoard
          // While sailing plays back, ships are drawn where the playback has got to (see shipsAsShown.ts).
          battle={battleAsShown(battle, playing)}
          selectedId={controls.selectedId}
          reachable={controls.reachable}
          targets={controls.targets}
          band={controls.band}
          arrow={controls.arrow}
          onTile={controls.clickTile}
          onHover={controls.hoverTile}
          knockedOut={knockedOut}
        >
          {playing.length > 0 && <EventPlayback key={playing.length} event={playing[0]} battle={battle} onDone={controls.nextEvent} />}
        </SeaBoard>
        <SidePanel controls={controls} />
      </div>
      <NavalLog lines={battle.log} />
    </div>
  )
}

/** Beside the sea: the picked ship's panel (or how to pick one) and End turn. */
function SidePanel({ controls }: { controls: NavalControls }) {
  return (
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
        <button type="button" className="buy-button" data-testid="naval-end-turn" disabled={controls.busy} onClick={controls.endTurn}>
          End turn
        </button>
      </div>
    </div>
  )
}

/** The fight on deck: who boarded whom, the grid battle, and the sea battle's log under it. */
function DeckFight({ battle, deck }: { battle: NavalBattle; deck: ReactNode }) {
  const boarding = battle.boarding!
  const boarder = battle.ships.find((ship) => ship.id === boarding.boarderId)
  const target = battle.ships.find((ship) => ship.id === boarding.targetId)
  return (
    <div className="naval-battle" data-testid="naval-deck-fight">
      <p className="naval-turn">
        <strong>
          {boarder?.name ?? 'A ship'} boarded {target?.name ?? 'a ship'}!
        </strong>{' '}
        The fight is on {target?.name ?? 'its'}’s deck. Beat the enemy captain to win the ship; if your captain falls, it’s lost.
      </p>
      {deck}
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
