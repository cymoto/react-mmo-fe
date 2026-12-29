/**
 * Where the action popup (ActionPopup.tsx) sits beside the adventurer, as plain functions.
 *
 * Usually it goes to the unit's right in the left half of the board and to its left in the
 * right half, so it stays on the board. It lines up with the unit's top in the top half and
 * grows upward from the unit's bottom in the bottom half, for the same reason.
 *
 * n: "if an enemy being targeted is behind the menu move the menu to the other side of the
 * character". So when the tile being targeted (or hovered) would sit under the menu, the menu
 * moves to the unit's other side. If there's no room on the board over there, it grows the
 * other way (up instead of down, or down instead of up) instead, and failing that it stays put.
 *
 * "Under the menu" is worked out in tiles: the popup measures itself (menuSpanOf) to know how
 * many tiles wide and tall it is, since the tiles get bigger or smaller with the screen.
 */
import type { Tile } from '../../../battle/grid'

/** How many tiles the menu covers across (`cols`) and down (`rows`). */
export interface MenuSpan {
  cols: number
  rows: number
}

/** A size in pixels (the menu's, or one tile's). */
export interface PixelSize {
  width: number
  height: number
}

/** Which side of the unit the menu is on. */
export type MenuSide = 'left' | 'right'

/** Where the popup sits on the board, as CSS percentages, and which side of the unit it's on. */
export interface PopupPlacement {
  side: MenuSide
  style: { left?: string; right?: string; top?: string; bottom?: string }
}

/** Which side the menu is on, and whether it hangs down from the unit's top or grows up from its bottom. */
interface Layout {
  side: MenuSide
  growth: 'down' | 'up'
}

/** The tiles the menu covers, from the `left` column to the `right` one and the `top` row to the `bottom` one (all included). */
interface TileBox {
  left: number
  right: number
  top: number
  bottom: number
}

/** A guess at the menu's size in tiles, used only until it has been measured (the main menu is about 3 x 3 tiles). */
const SPAN_BEFORE_MEASURING: MenuSpan = { cols: 3, rows: 3 }

/**
 * Where the popup goes for a unit on `tile`, on a board `cols` wide and `rows` tall. With a
 * `keepClear` tile (the one being targeted), it moves out of the way of that tile when it can.
 */
export const popupPlacement = (tile: Tile, cols: number, rows: number, keepClear?: Tile, span: MenuSpan = SPAN_BEFORE_MEASURING): PopupPlacement => {
  const usual = usualLayout(tile, cols, rows)
  const layout = keepClear ? layoutKeepingClear(usual, tile, keepClear, span, { cols, rows }) : usual
  return { side: layout.side, style: placementStyle(layout, tile, cols, rows) }
}

/**
 * How many tiles a menu of this many pixels covers each way. A menu that reaches even a little
 * into a tile counts as covering it, so it's rounded up (and it's always at least one tile).
 */
export const menuSpanOf = (menu: PixelSize, tile: PixelSize): MenuSpan => {
  return { cols: tilesCovered(menu.width, tile.width), rows: tilesCovered(menu.height, tile.height) }
}

/** How many tiles of `tileSize` pixels a length of `pixels` reaches into (at least one). */
const tilesCovered = (pixels: number, tileSize: number): number => {
  return Math.max(1, Math.ceil(pixels / tileSize))
}

/** The usual layout: on the side with more board, hanging toward the middle of the board. */
const usualLayout = (tile: Tile, cols: number, rows: number): Layout => {
  return { side: tile.x < cols / 2 ? 'right' : 'left', growth: tile.y < rows / 2 ? 'down' : 'up' }
}

/**
 * The usual layout if it leaves `keepClear` uncovered. Otherwise the first other layout that
 * leaves it uncovered and fits on the board: the other side first, then growing the other way,
 * then both. When none does, the usual layout after all.
 */
const layoutKeepingClear = (usual: Layout, tile: Tile, keepClear: Tile, span: MenuSpan, board: MenuSpan): Layout => {
  if (!covers(menuBox(usual, tile, span), keepClear)) return usual
  const flippedSide: Layout = { ...usual, side: usual.side === 'right' ? 'left' : 'right' }
  const flippedGrowth: Layout = { ...usual, growth: usual.growth === 'down' ? 'up' : 'down' }
  const flippedBoth: Layout = { side: flippedSide.side, growth: flippedGrowth.growth }
  const keepsClear = (layout: Layout) => {
    const box = menuBox(layout, tile, span)
    return fitsOnBoard(box, board) && !covers(box, keepClear)
  }
  return [flippedSide, flippedGrowth, flippedBoth].find(keepsClear) ?? usual
}

/** The tiles the menu covers in this layout, beside the unit on `tile`. */
const menuBox = (layout: Layout, tile: Tile, span: MenuSpan): TileBox => {
  const left = layout.side === 'right' ? tile.x + 1 : tile.x - span.cols
  const top = layout.growth === 'down' ? tile.y : tile.y - span.rows + 1
  return { left, right: left + span.cols - 1, top, bottom: top + span.rows - 1 }
}

/** True when the tile is one of the tiles in the box. */
const covers = (box: TileBox, tile: Tile): boolean => {
  return tile.x >= box.left && tile.x <= box.right && tile.y >= box.top && tile.y <= box.bottom
}

/** True when the whole box is on the board (nothing hangs off an edge). */
const fitsOnBoard = (box: TileBox, board: MenuSpan): boolean => {
  return box.left >= 0 && box.top >= 0 && box.right <= board.cols - 1 && box.bottom <= board.rows - 1
}

/**
 * The CSS for a layout, in percent of the board (so it scales with the board, like the units).
 * On the right it starts at the left edge of the next column; on the left its right edge is the
 * unit's left edge. Hanging down it starts at the unit's top; growing up it ends at the unit's bottom.
 */
const placementStyle = (layout: Layout, tile: Tile, cols: number, rows: number): PopupPlacement['style'] => {
  const colPercent = (count: number) => `${(count * 100) / cols}%`
  const rowPercent = (count: number) => `${(count * 100) / rows}%`
  const across = layout.side === 'right' ? { left: colPercent(tile.x + 1) } : { right: colPercent(cols - tile.x) }
  const down = layout.growth === 'down' ? { top: rowPercent(tile.y) } : { bottom: rowPercent(rows - tile.y - 1) }
  return { ...across, ...down }
}
