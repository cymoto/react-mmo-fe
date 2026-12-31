/**
 * The grid: terrain tiles (grassy plains, mountains, lakes, forests) with highlights
 * on top (blue where the picked adventurer can walk, red where the current
 * move can be used, orange where an aimed spell can be aimed), the gold
 * arrow, and the units drawn on top of it all (with Penelope's Bodyguard chain over them, GuardChains.tsx).
 *
 * The tiles are a CSS grid of divs. The arrow and the units sit on top with
 * "position: absolute", placed by percent so the board can be any width.
 * On a big map the board keeps a minimum tile size and scrolls sideways.
 * Which classes each tile gets is worked out in boardLook.ts, and each unit's in
 * unitLook.ts; the units themselves are drawn by UnitOnBoard.tsx and the fight
 * cards over the board by FightCards.tsx.
 *
 * After you end your turn, the enemy turn plays back on the board (usePlayback.ts, run by
 * BattleView.tsx and handed in as `playback`, since the turn bar needs it too): each enemy
 * walks tile by tile, then its attack is previewed on the board (its range tinted red, then its
 * target's tile flashing; green for a heal, see attackPreview.ts), then its attack's card shows,
 * one enemy after another. While an enemy walks or its preview plays, an invisible cover over
 * the board keeps clicks off it (like a card would).
 *
 * After an adventurer walks, the action popup (ActionPopup.tsx) shows beside them, on the
 * board, and stays (only on show) while they pick a target. The board also listens to the keyboard (useBattleKeys.ts), except while a fight card is up.
 */
import type { CSSProperties, MouseEvent } from 'react'
import type { Battle } from '../../../battle/battleState'
import { ActionPopup } from '../panels/ActionPopup'
import { useBattleKeys } from '../controls/useBattleKeys'
import { tileKey, type Tile } from '../../../battle/grid'
import { isMenuOpen } from '../controls/battleModes'
import { allTiles, tileClass } from './boardLook'
import { unitBox } from './unitLook'
import { PathArrow } from './PathArrow'
import { FightCards } from '../fightCard/FightCards'
import type { Playback } from './usePlayback'
import type { BattleControls } from '../controls/useBattleControls'
import { BoardUnits } from './UnitOnBoard'
import { previewTileClass, type PreviewPlay } from './attackPreview'
import { GuardChains } from './GuardChains'

export const BattleBoard = ({ battle, controls, playback }: { battle: Battle; controls: BattleControls; playback: Playback }) => {
  const { cols, rows } = battle.map
  // The fight scene or enemy walk playing now, if any (the keys wait for them too).
  const { scene } = playback
  // While an enemy walks or its attack is previewed, the board is covered and no card shows yet.
  const enemyWalking = playback.walk !== null || playback.previewing
  const keysBlocked = scene !== null || enemyWalking || isCardUp(battle, controls)
  useBattleKeys(battle, controls, keysBlocked)
  // Right-click goes back a step instead of opening the browser's menu.
  const backOnRightClick = (event: MouseEvent) => {
    event.preventDefault()
    controls.back()
  }
  // The frame holds a box that scrolls sideways when the board is wider than the screen
  // (a big map with tiles kept at a usable size, see .board in board.css), and the fight
  // cards, which cover the part of the board you can see rather than the whole wide board.
  return (
    // "--board-cols" is a CSS variable: board.css uses it for the board's minimum width and the room kept round it.
    <div className="board-frame" style={{ '--board-cols': cols } as CSSProperties}>
      <div className="board-scroll">
        <div
          className="board"
          // A name for the smoke tests (see smoke/README.md), like every data-testid in this file.
          data-testid="battle-board"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }}
          onPointerLeave={controls.leaveBoard}
          onContextMenu={backOnRightClick}
        >
          {allTiles(cols, rows).map((tile) => (
            <BoardTile key={tileKey(tile)} tile={tile} battle={battle} controls={controls} preview={playback.preview} />
          ))}
          <PathArrow path={controls.arrow} cols={cols} rows={rows} />
          <BoardUnits battle={battle} controls={controls} playback={playback} />
          {/* Penelope's Bodyguard chain to the ally she guards (see GuardChains.tsx). */}
          <GuardChains battle={battle} controls={controls} playback={playback} />
          {/* The teal cursor hides while the keys can't move it (a card or fight scene is up). */}
          <BoardCursorOutline tile={keysBlocked ? null : controls.cursor.outline} cols={cols} rows={rows} />
          {showsMenu(battle, controls) && (
            <ActionPopup
              unit={controls.selected!}
              battle={battle}
              popup={controls.popup}
              // While a target is picked, it moves out of the way of the tile being targeted (by the keys or the mouse).
              // Not while choosing a move: it would jump away just as the mouse heads for it.
              keepClear={targetedTile(controls.mode)}
              // While a target is picked it only shows the picked move; clicks go through to the board.
              passive={controls.mode.kind === 'targeting'}
            />
          )}
        </div>
      </div>
      {/* While an enemy walks (or its attack is previewed) nothing on the board can be clicked, and no card shows (a parry waits until it has arrived). */}
      {enemyWalking ? <div className="board-playback-cover" data-testid="enemy-walking" /> : <FightCards battle={battle} scene={scene} controls={controls} />}
    </div>
  )
}

/** True while a quick-time card or the parry is up, or the battle is over: then the grid's keys do nothing. */
const isCardUp = (battle: Battle, controls: BattleControls): boolean => {
  return battle.result !== 'fighting' || battle.parry !== null || controls.casting !== null || controls.shot !== null || controls.strike !== null
}

/**
 * The action popup is on the board from the moment the picked adventurer has walked until they've
 * acted: while they choose what to do, and (just to show what was picked) while they pick a target.
 */
const showsMenu = (battle: Battle, controls: BattleControls): boolean => {
  return battle.result === 'fighting' && isMenuOpen(controls.mode) && controls.selected !== undefined
}

/** The tile being targeted while a target is picked, or undefined at any other time. */
const targetedTile = (mode: BattleControls['mode']): Tile | undefined => {
  return mode.kind === 'targeting' ? mode.hover : undefined
}

/**
 * One square of the grid. It tells the controls when the mouse comes onto it and when it's clicked.
 * While an enemy's attack is previewed, its range tint or flash is added on top (board.css lists
 * those classes after the others, so they win).
 */
const BoardTile = ({ tile, battle, controls, preview }: { tile: Tile; battle: Battle; controls: BattleControls; preview: PreviewPlay | null }) => {
  const look = tileClass(battle, controls, tile)
  const previewLook = previewTileClass(preview, tile)
  const className = previewLook ? `${look} ${previewLook}` : look
  return <div className={className} data-testid="battle-tile" onPointerEnter={() => controls.pointAt(tile)} onClick={() => controls.clickTile(tile)} />
}

/**
 * The keyboard's cursor: a teal square outline on one tile (see boardCursor.ts), drawn over the
 * units so it shows on whoever it's on. Clicks go straight through it to the tile underneath.
 */
const BoardCursorOutline = ({ tile, cols, rows }: { tile: Tile | null; cols: number; rows: number }) => {
  if (!tile) return null
  const { left, top, width, height } = unitBox(tile, cols, rows)
  return <div className="board-cursor" data-testid="battle-cursor" style={{ left, top, width, height }} />
}
