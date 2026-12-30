/**
 * The board cursor, as plain functions: a teal square outline that marks one tile, so the
 * grid can be played from the keyboard while nobody is picked (useBattleKeys.ts presses the
 * keys, useBoardCursor.ts keeps where it is, BattleBoard.tsx draws it).
 *
 * - While nobody is picked, WASD or the arrow keys move it one tile at a time (a held key
 *   slides it), and it stops at the board's edges. Enter or Space on a tile works like a click
 *   there when that does something useful (see confirmsByClick).
 * - While picking who an attack or spell is for, the same outline sits on the target, so you
 *   can see who the arrows picked.
 * - It starts on the middle tile and then stays where it was left, turn after turn. The mouse
 *   moves it too, but hides it: it only shows again once a key is pressed.
 */
import { isStructure } from '../../../battle/board/structures'
import type { Battle } from '../../../battle/battleState'
import { isInside, type BattleMap, type Tile } from '../../../battle/grid'
import { stepToward, type Direction } from '../../shared/keyboard/keys'
import type { Mode } from './battleModes'
import { unitOnTile } from './battleTargets'
import { readyToMove } from './keyboardTargeting'

/** Where the cursor is, and whether it's drawn (only after a key press; the mouse hides it). */
export interface BoardCursor {
  tile: Tile
  shown: boolean
}

/** The middle tile of the board (rounded down to the left and up on an even size). */
const middleTile = (map: BattleMap): Tile => {
  return { x: Math.floor(map.cols / 2), y: Math.floor(map.rows / 2) }
}

/** The cursor at the start of a battle: on the middle tile, hidden until a key is pressed. */
export const firstCursor = (map: BattleMap): BoardCursor => {
  return { tile: middleTile(map), shown: false }
}

/** The cursor's tile, or the middle tile when it's off the board (left over from a bigger board). */
export const cursorTileOn = (map: BattleMap, tile: Tile): Tile => {
  return isInside(map, tile) ? tile : middleTile(map)
}

/** The cursor's tile one step that way, or the same tile when that step would leave the board. */
export const cursorStep = (tile: Tile, direction: Direction, map: BattleMap): Tile => {
  const next = stepToward(tile, direction)
  return isInside(map, next) ? next : tile
}

/**
 * True when Enter (or Space) on this tile should work just like clicking it: on an adventurer
 * who can still move (it picks them), or on an enemy, cart or gate door (it shows their info).
 * False on an empty tile or an adventurer who's done: there Enter picks the first adventurer who
 * can still move instead, as it always has.
 */
export const confirmsByClick = (battle: Battle, tile: Tile): boolean => {
  const here = unitOnTile(battle, tile)
  if (!here) return false
  if (here.side === 'enemy' || isStructure(here)) return true
  return readyToMove(battle).some((unit) => unit.id === here.id)
}

/**
 * Where to draw the teal outline right now, or null for nowhere: the cursor's own tile while
 * nobody is picked, the target while picking who a move is for, and nothing at any other step
 * or while the cursor is hidden. A tile left off a smaller board goes back to the middle.
 */
export const shownCursorTile = (mode: Mode, cursor: BoardCursor, map: BattleMap): Tile | null => {
  if (!cursor.shown) return null
  if (mode.kind === 'targeting') return mode.hover ?? null
  if (mode.kind !== 'idle') return null
  return cursorTileOn(map, cursor.tile)
}
