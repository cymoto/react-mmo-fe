/**
 * The battle board's mouse handlers (handed out by useBattleControls.ts): the mouse coming onto
 * a tile (the gold arrow or the target follows it, and so does the keyboard's cursor, hidden)
 * and leaving the board. They only change the screen's mode; nothing is sent to the rules.
 */
import type { Reachable } from '../../../battle/board/paths'
import type { Tile } from '../../../battle/grid'
import type { BattleUnit } from '../../../battle/units'
import { modeOffBoard, modeOnHover, type Mode } from './battleModes'
import type { SetMode } from './commandCarriers'
import type { BoardCursorControls } from './useBoardCursor'

/** The three mouse handlers (see BattleControls in useBattleControls.ts). */
export interface PointerHandlers {
  hoverTile: (tile: Tile) => void
  pointAt: (tile: Tile) => void
  leaveBoard: () => void
}

/** What the mouse handlers need: the mode and who's picked, where they can walk, the board cursor, and a way to change the mode. */
export interface PointerState {
  mode: Mode
  selected: BattleUnit | undefined
  reachable: Reachable
  cursor: BoardCursorControls
  setMode: SetMode
}

/** The mouse moving over the board: hovering a tile (the arrow or target follows it) and leaving the board. */
export const pointerHandlers = ({ mode, selected, reachable, cursor, setMode }: PointerState): PointerHandlers => {
  /** Changes the mode when there's a change to make (null means nothing changes). */
  const changeMode = (next: Mode | null) => {
    if (next) setMode(next)
  }
  const hoverTile = (tile: Tile) => changeMode(modeOnHover(mode, tile, selected, reachable))
  return {
    hoverTile,
    pointAt: (tile) => {
      hoverTile(tile)
      cursor.followMouse(tile)
    },
    leaveBoard: () => changeMode(modeOffBoard(mode)),
  }
}
