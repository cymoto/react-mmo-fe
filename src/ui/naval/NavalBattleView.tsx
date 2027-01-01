/**
 * The sea battle screen: the board (with the action popup beside the picked ship), and under
 * it the picked ship's panel (its bars), End turn and Give up (see battle/panels/GiveUpButton.tsx), and the log.
 *
 * How to play (like the land battle): click one of your ships (teal flag), or Tab to it. The
 * tiles it can sail to with its moves left light up, and a gold arrow follows the mouse (or the
 * arrow keys) tile by tile to show its course: moving back over the arrow shortens it, moving on
 * stretches it (so you can draw a loop and end up straight ahead but facing up or down), and a
 * tile you skipped past is filled in by the shortest way on. Click a lit tile (or press Enter) to
 * sail there; the ship ends facing the way of its last step. Then the action popup opens beside
 * it: Port cannons, Starboard cannons, Rifles, Board and Wait, each greyed out with the reason
 * when it can't be used. Clicking the picked ship opens the popup without sailing. Escape goes
 * back a step, and takes the sail back. A ship has its kind's moves a turn and can split them
 * up: sail a bit, fire, sail on, fire the other side, and so on, until it runs out or you pick
 * Wait. Each gun fires once a turn; boarding ends the ship's turn. With one target an order goes
 * straight away; with several, the targets light up red and you click one (or pick it with the
 * arrows and Enter). End turn lets the enemy fleet sail and fire. Clicking an enemy ship (red
 * flag) shows it in the panel.
 *
 * After each order the screen plays back what happened (battle.events): a ship
 * gliding along its course tile by tile (yours, and every pirate ship in the enemy
 * turn), the cannonballs, the rifle card or the boarding, one after another. Clicks
 * wait until the playback is over. The rules have already worked out every loss, but the board
 * and the ship panel only show a loss once the playback does: a ship's hull bar drops a step as
 * each cannonball that hits lands, its crew and riflemen as they fall on the rifle card, a
 * boarding's result once its banner says so, and a sunk ship stays until its broadside is over
 * (see playback/lossesAsShown.ts).
 *
 * Boarding starts a fight on the boarded ship's deck (see src/naval/boarding/boarding.ts).
 * Once the playback is over, the deck's grid battle (`deckView`, the battle screen
 * of src/ui/battle/BattleView.tsx) shows instead of the sea until the fight on deck
 * is won or lost; then the sea comes back and the boarding's end plays.
 */
import type { ReactNode } from 'react'
import type { Battle } from '../../battle/battleState'
import type { NavalCommand } from '../../naval/commands'
import { findShip, shipsOf, type NavalBattle } from '../../naval/navalBattle'
import { EventPlayback } from './playback/EventPlayback'
import { ErrorBoundary } from '../shared/ErrorBoundary'
import { NavalActionPopup } from './board/NavalActionPopup'
import { battleWithLossesAsShown } from './playback/lossesAsShown'
import { battleAsShown } from './playback/shipsAsShown'
import { usePlaybackBeats } from './playback/useNavalClock'
import { SeaBoard } from './board/SeaBoard'
import { SeaCursorOutline } from './board/SeaCursorOutline'
import { ShipPanel } from './ShipPanel'
import { GiveUpButton } from '../battle/panels/GiveUpButton'
import { useKnockedOutWalls } from './board/useKnockedOutWalls'
import { useNavalControls, type NavalControls } from './useNavalControls'
import { useNavalKeys } from './useNavalKeys'

interface NavalBattleViewProps {
  battle: NavalBattle
  /** Runs an order; hands back the new battle (the same one when nothing happened). */
  send: (command: NavalCommand) => NavalBattle | null
  /** Draws the fight on deck while a ship is being boarded (the grid battle screen, sending to the right battle). */
  deckView: (deck: Battle) => ReactNode
  /** What Give up's "are you sure?" card says losing this battle costs (see battle/giveUpWords.ts). */
  giveUpWarning: string
}

export const NavalBattleView = ({ battle, send, deckView, giveUpWarning }: NavalBattleViewProps) => {
  // What's picked, aimed and playing, and what each click does (see useNavalControls.ts).
  const controls = useNavalControls(battle, send)
  const playing = controls.playing
  // The keys play the sea, but not while the fight on deck (with its own keys) or the battle is over.
  useNavalKeys(controls.keys, Boolean(battle.boarding) || battle.result !== null)
  // At a port raid: the wall cannons knocked out so far, drawn broken on the beach wall.
  const knockedOut = useKnockedOutWalls(battle)
  // How many beats (balls landed, men fallen...) of the event showing have played, and so
  // each ship's hull, crew and riflemen as the playback has shown them so far.
  const beats = usePlaybackBeats(playing[0])
  const shown = battleWithLossesAsShown(battle, controls.playedFrom && { ...controls.playedFrom, playing, beats })
  // The fight on deck shows once what led up to it has played.
  if (battle.boarding && playing.length === 0) return <DeckFight battle={battle} deck={deckView(battle.boarding.battle)} />
  return (
    <div className="naval-battle">
      {/* data-testid and data-turn are for the smoke tests (see smoke/README.md), like the others in this file. */}
      <p className="naval-turn" data-testid="naval-turn" data-turn={battle.turn}>
        Turn {battle.turn}
        {battle.result === 'won' && <strong> — Victory! Every enemy ship is sunk or taken.</strong>}
        {battle.result === 'lost' && <strong> — {defeatWords(battle)}</strong>}
      </p>
      <div className="naval-field" data-testid="naval-field" data-busy={controls.busy}>
        <SeaBoard
          // While sailing plays back, ships are drawn where the playback has got to (see shipsAsShown.ts).
          battle={battleAsShown(shown, playing)}
          selectedId={controls.selectedId}
          reachable={controls.reachable}
          targets={controls.targets}
          band={controls.band}
          arrow={controls.arrow}
          onTile={controls.clickTile}
          onHover={controls.hoverTile}
          knockedOut={knockedOut}
        >
          {/* A playback piece that fails to draw is skipped (the board already shows where things ended up), never the whole page. */}
          {playing.length > 0 && (
            <ErrorBoundary key={playing.length} fallback={null} onError={controls.nextEvent}>
              <EventPlayback event={playing[0]} battle={shown} onDone={controls.nextEvent} />
            </ErrorBoundary>
          )}
          <SeaCursorOutline tile={controls.outline} cols={battle.sea.cols} rows={battle.sea.rows} />
          {controls.menu && <NavalActionPopup menu={controls.menu} cols={battle.sea.cols} rows={battle.sea.rows} onHover={controls.hoverLine} onPick={controls.pickLine} />}
        </SeaBoard>
        <BottomBar controls={controls} shown={shown} giveUpWarning={giveUpWarning} />
      </div>
      <NavalLog lines={battle.log} />
    </div>
  )
}

/** Under the sea: the picked (or clicked) ship's panel (its bars as the playback has shown them), and End turn and Give up at the right. */
const BottomBar = ({ controls, shown, giveUpWarning }: { controls: NavalControls; shown: NavalBattle; giveUpWarning: string }) => {
  const selected = controls.selected && (findShip(shown, controls.selected.id) ?? controls.selected)
  return (
    <div className="naval-bottom">
      {selected ? <ShipPanel ship={selected} options={controls.options} /> : <span />}
      <div className="naval-turn-buttons">
        <button type="button" className="buy-button" data-testid="naval-end-turn" disabled={controls.busy} onClick={controls.endTurn}>
          End turn
        </button>
        <GiveUpButton warning={giveUpWarning} disabled={controls.busy} onGiveUp={controls.giveUp} />
      </div>
    </div>
  )
}

/** How a lost battle is put at the top: the fleet gone, or (with ships still afloat) given up. */
const defeatWords = (battle: NavalBattle): string => {
  return shipsOf(battle, 'player').length > 0 ? 'Defeat. You gave up the fight.' : 'Defeat. Your fleet is gone.'
}

/** The fight on deck: who boarded whom, the grid battle, and the sea battle's log under it. */
const DeckFight = ({ battle, deck }: { battle: NavalBattle; deck: ReactNode }) => {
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
const NavalLog = ({ lines }: { lines: string[] }) => {
  const newest = lines.slice(-10).reverse()
  return (
    <ol className="naval-log" aria-label="Battle log">
      {newest.map((line, index) => (
        <li key={lines.length - index}>{line}</li>
      ))}
    </ol>
  )
}
