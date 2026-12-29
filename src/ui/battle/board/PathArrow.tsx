/**
 * The gold arrow that shows where a unit (or a ship) will go, Fire Emblem style.
 *
 * It's an SVG drawn over the whole board. The SVG's "viewBox" is the board
 * measured in tiles (cols wide, rows tall), so a point like 2.5,1.5 is the
 * middle of the tile at x 2, y 1, whatever size the board is on screen.
 * Both the battle grid and the sea board use it, so they look the same.
 */
import type { Tile } from '../../../battle/grid'
import { arrowPoints } from './boardLook'

/** The colour of the gold arrow and its head. */
const ARROW_GOLD = '#f5c542'

/** The gold arrow, as a line through the middle of each tile on the path, with a head at the end. */
export const PathArrow = ({ path, cols, rows }: { path: Tile[]; cols: number; rows: number }) => {
  // A path of one tile is just where the unit stands: nothing to draw yet.
  if (path.length < 2) return null
  return (
    <svg className="arrow-layer" data-testid="path-arrow" viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      <defs>
        {/* A "marker" is a small shape SVG stamps on the end of a line: here, the arrow's head. */}
        <marker id="arrow-head" viewBox="0 0 4 4" refX={2} refY={2} markerWidth={2.4} markerHeight={2.4} orient="auto">
          <path d="M0,0 L4,2 L0,4 z" fill={ARROW_GOLD} />
        </marker>
      </defs>
      <polyline
        points={arrowPoints(path)}
        fill="none"
        stroke={ARROW_GOLD}
        strokeWidth={0.22}
        strokeLinejoin="round"
        strokeLinecap="round"
        markerEnd="url(#arrow-head)"
      />
    </svg>
  )
}
