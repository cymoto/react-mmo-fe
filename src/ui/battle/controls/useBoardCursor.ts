/**
 * useBoardCursor: keeps the board cursor (the teal square outline, see boardCursor.ts) in
 * React state. It lives as long as the battle screen does, so it stays where it was left
 * from one turn to the next.
 */
import { useState } from 'react'
import type { Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import type { Direction } from '../../shared/keyboard/keys'
import { cursorStep, cursorTileOn, firstCursor, shownCursorTile, type BoardCursor } from './boardCursor'
import type { Mode } from './battleModes'

/** What the battle controls need from the cursor. */
export interface BoardCursorControls {
  /** The cursor's tile (shown or not), always on the board. */
  tile: Tile
  /** Where the teal outline is drawn right now, or null when it isn't. */
  outline: Tile | null
  /** An arrow key or WASD: one tile that way (it stops at the edges), and the outline shows. */
  step: (direction: Direction) => void
  /** Puts the cursor on a tile and shows it (Tab and Shift+Tab take it to the adventurer they pick). */
  placeOn: (tile: Tile) => void
  /** Any battle key: the outline shows. */
  show: () => void
  /** The mouse came onto a tile: the cursor follows it, hidden until the next key press. */
  followMouse: (tile: Tile) => void
}

export const useBoardCursor = (battle: Battle, mode: Mode): BoardCursorControls => {
  // useState with a function: the function only runs on the first draw, to make the starting value.
  const [cursor, setCursor] = useState<BoardCursor>(() => firstCursor(battle.map))
  return {
    tile: cursorTileOn(battle.map, cursor.tile),
    outline: shownCursorTile(mode, cursor, battle.map),
    // "previous => ..." works from the newest value, even if two changes land in one key press.
    step: (direction) => setCursor((previous) => ({ tile: cursorStep(cursorTileOn(battle.map, previous.tile), direction, battle.map), shown: true })),
    placeOn: (tile) => setCursor({ tile, shown: true }),
    show: () => setCursor((previous) => (previous.shown ? previous : { ...previous, shown: true })),
    followMouse: (tile) => setCursor({ tile, shown: false }),
  }
}
