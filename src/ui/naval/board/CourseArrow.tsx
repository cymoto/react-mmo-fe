/**
 * The sea board's course arrow: the course the picked ship will sail, coloured step by
 * step by how much of the ship's moves it uses (green, then yellow, then red on the last
 * move; see stepColour in naval/courseLook.ts).
 *
 * Like the land battle's gold arrow (battle/board/PathArrow.tsx), it's an SVG over the
 * whole board whose "viewBox" is measured in tiles, so 2.5,1.5 is the middle of the tile
 * at x 2, y 1. The difference: each step is its own short line in its own colour, and the
 * head at the end takes the last step's colour.
 */
import type { Tile } from '../../../battle/grid'
import type { StepColour } from '../../../naval/courseLook'
import { arrowPoints } from '../../battle/board/boardLook'

/** The colour each kind of step is drawn in (the same light green, yellow and red as the rest of the game). */
const STEP_COLOURS: Record<StepColour, string> = {
  green: '#4ade80',
  yellow: '#facc15',
  red: '#f87171',
}

/** The arrow's tiles and the colour of each step (one fewer colours than tiles). */
export const CourseArrow = ({ path, colours, cols, rows }: { path: Tile[]; colours: StepColour[]; cols: number; rows: number }) => {
  // A path of one tile is just where the ship is: nothing to draw yet.
  if (path.length < 2) return null
  const lastColour = colours[colours.length - 1] ?? 'green'
  return (
    <svg className="arrow-layer" data-testid="path-arrow" viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      <defs>
        {/* A "marker" is a small shape SVG stamps on the end of a line: here, the arrow's head, in the last step's colour. */}
        <marker id="course-arrow-head" viewBox="0 0 4 4" refX={2} refY={2} markerWidth={2.4} markerHeight={2.4} orient="auto">
          <path d="M0,0 L4,2 L0,4 z" fill={STEP_COLOURS[lastColour]} />
        </marker>
      </defs>
      {path.slice(1).map((tile, step) => (
        <CourseStep key={step} from={path[step]} to={tile} colour={STEP_COLOURS[colours[step] ?? lastColour]} last={step === path.length - 2} />
      ))}
    </svg>
  )
}

/** One step of the arrow: a line from the middle of one tile to the middle of the next, with the head on the last one. */
const CourseStep = ({ from, to, colour, last }: { from: Tile; to: Tile; colour: string; last: boolean }) => {
  return (
    <polyline
      points={arrowPoints([from, to])}
      fill="none"
      stroke={colour}
      strokeWidth={0.22}
      // Round ends, so the steps join up smoothly round corners.
      strokeLinejoin="round"
      strokeLinecap="round"
      markerEnd={last ? 'url(#course-arrow-head)' : undefined}
    />
  )
}
