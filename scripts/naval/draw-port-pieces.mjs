/**
 * Draws the pieces for a pirate raid on the port into public/art/naval/ (48 x 48 each, seen from above):
 * - beach-wall.svg: one tile of the stone sea wall on the beach. The wall's walkway is on the left,
 *   its battlements face the sea, then sand, wet sand, a line of foam and shallow water on the right.
 *   The pattern repeats every 12 rows, so a column of these tiles reads as one long wall.
 * - wall-cannon.svg: a cannon on its wooden carriage, laid over a beach-wall tile, its barrel
 *   poking through a gap in the battlements and pointing right, out to sea.
 * - wall-cannon-down.svg: the same cannon knocked out: the barrel thrown askew, the carriage
 *   in splinters and a black scorch mark.
 */
import { Canvas, material, tint } from '../pixel-canvas.mjs'
import { savePicture } from './naval-canvas.mjs'

const SIZE = 48

// The wall pattern repeats every WALL_PERIOD rows: a battlement (merlon) block, then a gap (crenel).
const WALL_PERIOD = 12
const CRENEL_ROWS = 3 // the last 3 rows of each period are the gap a cannon fires through

// Columns, left to right.
const WALKWAY_END = 12 // x 0-11: the flagstones on top of the wall
const PARAPET_END = 16 // x 12-15: the battlements along the sea side
const FACE_END = 18 // x 16-17: the wall's outer face, in shadow
const SAND_END = 34 // x 18-33: dry sand (the first column in the wall's shadow)
const WET_END = 38 // x 34-37: wet sand
// Then foam, shallow water and nothing (the sea tile shows through).

const FLAGSTONE = '#9aa1ad'
const MORTAR = '#6b7280'
const PARAPET = '#b4bac4'
const PARAPET_TOP = '#cfd4dc'
const CRENEL = '#575e6b' // the walkway seen through a gap in the battlements
const FACE = '#4a505c'
const SAND_SHADOW = '#b89a62'
const SAND = '#e0c48a'
const SAND_GRAIN = '#cdb077'
const WET_SAND = '#b49764'
const FOAM = '#f4fbff'
const SHALLOW = '#2f8a92'
const DEEPER = '#1d6670'

const WOOD = material('#8a5a30')
const DARK_WOOD = material('#5a3a20')
const IRON = material('#3a3f4b')
const SCORCH = '#1b1f2a'
const SMOKE = '#8a8f98'

// ---------------------------------------------------------------------------
// The beach wall tile
// ---------------------------------------------------------------------------

/** A small fixed "random" number from 0 to 1 for a pixel, so the sand grain is the same every run. */
const grain = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}

/** True for the rows of the gap between two battlement blocks. */
const isCrenelRow = (y) => {
  return y % WALL_PERIOD >= WALL_PERIOD - CRENEL_ROWS
}

/** The flagstones on top of the wall, laid like bricks: a mortar line every 6 rows, joints staggered. */
const walkwayColour = (x, y) => {
  const course = Math.floor(y / 6)
  const jointX = course % 2 === 0 ? 5 : 10
  if (y % 6 === 5 || x === jointX) return MORTAR
  return grain(x, y) > 0.85 ? tint(FLAGSTONE, 0.15) : FLAGSTONE
}

/** The battlements: solid blocks (lighter on top) with a gap every WALL_PERIOD rows. */
const parapetColour = (x, y) => {
  if (isCrenelRow(y)) return CRENEL
  return x === WALKWAY_END ? PARAPET_TOP : PARAPET
}

/** Where the foam line is on a row: it wanders a little, repeating every 24 rows so tiles join up. */
const foamColumn = (y) => {
  return WET_END + Math.round(1.5 * Math.sin((2 * Math.PI * y) / 24))
}

/** The colour of the sand, wet sand, foam and water at a pixel right of the wall (null is see-through). */
const beachColour = (x, y) => {
  if (x < FACE_END + 1) return SAND_SHADOW
  const foam = foamColumn(y)
  if (x < SAND_END) return grain(x, y) > 0.8 ? SAND_GRAIN : SAND
  if (x < foam) return WET_SAND
  if (x === foam) return FOAM
  if (x <= foam + 3) return grain(x, y) > 0.9 ? FOAM : SHALLOW
  if (x <= foam + 6) return DEEPER
  return null
}

/** The colour of one pixel of the beach wall tile. */
const beachWallColour = (x, y) => {
  if (x < WALKWAY_END) return walkwayColour(x, y)
  if (x < PARAPET_END) return parapetColour(x, y)
  if (x < FACE_END) return FACE
  return beachColour(x, y)
}

const beachWall = () => {
  const canvas = new Canvas(SIZE, SIZE)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) canvas.set(x, y, beachWallColour(x, y))
  return canvas
}

// ---------------------------------------------------------------------------
// The wall cannon (laid over a beach-wall tile; its barrel fires through the gap at rows 21-23)
// ---------------------------------------------------------------------------

/** The middle row of the gap the barrel pokes through. */
const BARREL_ROW = 22

/** Three cannonballs piled beside the gun. */
const cannonballs = (canvas) => {
  for (const [x, y] of [[3, 41], [8, 41], [5.5, 37]]) canvas.ellipse(x, y, 2.2, 2.2, IRON)
}

/** The wooden gun carriage with a wheel at each corner. */
const carriage = (canvas) => {
  canvas.rect(3, BARREL_ROW - 5, 11, BARREL_ROW + 5, WOOD)
  for (const x of [3, 8]) {
    canvas.rect(x, BARREL_ROW - 7, x + 2, BARREL_ROW - 6, DARK_WOOD, { edge: false })
    canvas.rect(x, BARREL_ROW + 6, x + 2, BARREL_ROW + 7, DARK_WOOD, { edge: false })
  }
}

/** The iron barrel: a thick breech with a knob at the back, a long tube and a ring at the muzzle. */
const barrel = (canvas) => {
  canvas.ellipse(2.5, BARREL_ROW + 0.5, 1.5, 1.5, IRON)
  canvas.rect(3, BARREL_ROW - 2, 9, BARREL_ROW + 2, IRON)
  canvas.rect(9, BARREL_ROW - 1, 20, BARREL_ROW + 1, IRON)
  canvas.rect(20, BARREL_ROW - 2, 21, BARREL_ROW + 2, IRON)
  canvas.dots([[5, BARREL_ROW - 1], [6, BARREL_ROW - 1], [11, BARREL_ROW - 1], [14, BARREL_ROW - 1]], IRON.light)
}

const wallCannon = () => {
  const canvas = new Canvas(SIZE, SIZE)
  cannonballs(canvas)
  carriage(canvas)
  barrel(canvas)
  canvas.outline()
  return canvas
}

/** The cannon after it's hit: a scorch mark, splintered planks, the barrel thrown askew and a wisp of smoke. */
const wallCannonDown = () => {
  const canvas = new Canvas(SIZE, SIZE)
  canvas.ellipse(8, BARREL_ROW, 7, 6, { base: SCORCH, light: SCORCH, shade: SCORCH, edge: SCORCH }, { edge: false, flat: true })
  canvas.line([2, BARREL_ROW - 5], [7, BARREL_ROW - 2], 1.6, WOOD, { edge: false })
  canvas.line([4, BARREL_ROW + 6], [10, BARREL_ROW + 3], 1.6, WOOD, { edge: false })
  canvas.line([9, BARREL_ROW - 6], [11, BARREL_ROW + 1], 1.4, DARK_WOOD, { edge: false })
  canvas.line([3, BARREL_ROW + 8], [15, BARREL_ROW - 3], 2.6, IRON)
  canvas.ellipse(3, BARREL_ROW + 8, 1.6, 1.6, IRON)
  canvas.ellipse(5.5, 39, 2.2, 2.2, IRON)
  canvas.dots([[11, BARREL_ROW - 9], [12, BARREL_ROW - 10], [10, BARREL_ROW - 11], [13, BARREL_ROW - 12], [12, BARREL_ROW - 13]], SMOKE)
  canvas.outline()
  return canvas
}

/** Draws the beach wall and both wall cannons. */
export const drawPortPieces = () => {
  savePicture('beach-wall', beachWall())
  savePicture('wall-cannon', wallCannon())
  savePicture('wall-cannon-down', wallCannonDown())
}
