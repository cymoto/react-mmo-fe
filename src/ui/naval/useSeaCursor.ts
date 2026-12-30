/**
 * useSeaCursor: the keyboard's cursor on the sea, a teal square outline on one tile (like the
 * land battle's board cursor, src/ui/battle/controls/useBoardCursor.ts). WASD or the arrow keys
 * move it while no ship is picked, and Enter or Space works on the ship under it.
 *
 * It starts on the middle of the sea and stays where it was left, turn after turn. The mouse
 * moves it too but hides it: it only shows again once a key is pressed.
 */
import { useState } from 'react'
import type { Tile } from '../../battle/grid'
import type { Sea } from '../../naval/sea'
import type { Direction } from '../shared/keyboard/keys'
import { seaCursorStep } from './navalOrders'

/** What the controls need from the cursor. */
export interface SeaCursor {
  /** The cursor's tile (shown or not). */
  tile: Tile
  /** True once a key was pressed (the mouse hides it again). */
  shown: boolean
  /** An arrow key or WASD: one tile that way (it stops at the edges), and it shows. */
  step: (direction: Direction) => void
  /** Puts it on a tile and shows it (Tab takes it to the ship it picks). */
  placeOn: (tile: Tile) => void
  /** Puts it on a tile, hidden (the mouse came onto that tile). */
  followMouse: (tile: Tile) => void
}

export const useSeaCursor = (sea: Sea): SeaCursor => {
  // useState with a function: the function only runs on the first draw, to make the starting value.
  const [cursor, setCursor] = useState(() => ({ tile: middleOf(sea), shown: false }))
  return {
    ...cursor,
    // "previous => ..." works from the newest value, even if two changes land in one key press.
    step: (direction) => setCursor((previous) => ({ tile: seaCursorStep(sea, previous.tile, direction), shown: true })),
    placeOn: (tile) => setCursor({ tile, shown: true }),
    followMouse: (tile) => setCursor((previous) => (previous.shown || previous.tile.x !== tile.x || previous.tile.y !== tile.y ? { tile, shown: false } : previous)),
  }
}

/** The middle tile of the sea (rounded down). */
const middleOf = (sea: Sea): Tile => {
  return { x: Math.floor(sea.cols / 2), y: Math.floor(sea.rows / 2) }
}
