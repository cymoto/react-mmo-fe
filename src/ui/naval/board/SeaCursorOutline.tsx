/**
 * The keyboard's cursor on the sea: a teal square outline on one tile (see useSeaCursor.ts),
 * drawn in the layer over the board and placed by percent, like the land battle's board cursor.
 * Clicks go straight through it to the tile underneath.
 */
import type { Tile } from '../../../battle/grid'

export const SeaCursorOutline = ({ tile, cols, rows }: { tile: Tile | null; cols: number; rows: number }) => {
  if (!tile) return null
  const style = { left: `${(tile.x * 100) / cols}%`, top: `${(tile.y * 100) / rows}%`, width: `${100 / cols}%`, height: `${100 / rows}%` }
  return <div className="naval-cursor" data-testid="naval-cursor" style={style} />
}
