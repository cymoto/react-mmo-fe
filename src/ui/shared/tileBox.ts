/**
 * Where one tile sits on a board, as CSS percents of the board's size, so the board can be any
 * width on screen. Used for the land battle's units and the sea battle's cursor and gliding ships.
 */

/** A tile's box: its top-left corner and its size, each as a CSS percent like "25%". */
export interface TileBox {
  left: string
  top: string
  width: string
  height: string
}

/** The box of the tile at `spot` (a whole tile, or a spot between tiles for something moving) on a board `cols` wide and `rows` tall. */
export const tileBox = (spot: { x: number; y: number }, cols: number, rows: number): TileBox => {
  return { left: `${(spot.x * 100) / cols}%`, top: `${(spot.y * 100) / rows}%`, width: `${100 / cols}%`, height: `${100 / rows}%` }
}
