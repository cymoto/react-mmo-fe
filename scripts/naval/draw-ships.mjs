/**
 * Draws the warship seen from above, one picture per way it can sail:
 * ship-up.svg, ship-down.svg, ship-left.svg, ship-right.svg (48 x 48 each).
 *
 * How it works:
 * - The ship is described once, sailing UP (bow at the top), in "ship
 *   coordinates" on a 48 x 48 square.
 * - For the other three directions every point is turned around the middle of
 *   the square before it's painted. Turning the points (not the finished
 *   picture) keeps the light coming from the top left in every picture.
 * - The sails are white so the battle screen can tint them by side.
 */
import { Canvas, material } from '../pixel-canvas.mjs'
import { savePicture } from './naval-canvas.mjs'

const SIZE = 48

const HULL = material('#6b4426') // outer hull wood
const DECK = material('#b0814f') // deck planks
const QUARTERDECK = material('#9a6c3e') // the raised deck at the stern
const SEAM = '#7f5a35' // the dark lines between planks
const CANNON = material('#3a3f4b')
const PORT = '#1b1f2a' // the dark opening the cannon pokes out of
const MAST = material('#5a3a20')
const SAIL = material('#eef0ea')
const ROPE = '#8c7a5b'

/** How each direction turns a point from the "sailing up" ship onto the canvas. */
const TURNS = {
  up: ([x, y]) => [x, y],
  right: ([x, y]) => [SIZE - y, x],
  down: ([x, y]) => [SIZE - x, SIZE - y],
  left: ([x, y]) => [y, SIZE - x],
}

/** Paints shapes given in ship coordinates onto a canvas turned one way. */
class TurnedPainter {
  constructor(direction) {
    this.canvas = new Canvas(SIZE, SIZE)
    this.turn = TURNS[direction]
  }

  /** A filled, shaded shape through these corner points. */
  shape(points, mat, options) {
    this.canvas.polygon(points.map(this.turn), mat, options)
  }

  /** A box covering the pixels from (x0, y0) up to, not including, (x1, y1). */
  box(x0, y0, x1, y1, mat, options) {
    this.shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], mat, options)
  }

  /** Flat single-colour pixels with no shading or edge (seams, ropes). */
  flat(x0, y0, x1, y1, color) {
    this.box(x0, y0, x1, y1, { base: color, light: color, shade: color, edge: color }, { edge: false, flat: true })
  }
}

// ---------------------------------------------------------------------------
// The parts of the ship (sailing up, bow at the top)
// ---------------------------------------------------------------------------

/** The long pointed wooden hull, with the bowsprit pole sticking out the front. */
function paintHull(p) {
  p.box(23, 1, 25, 6, MAST, { edge: false })
  p.shape(
    [[24, 4], [28, 8], [31, 14], [32, 20], [32, 37], [31, 42], [28, 45], [20, 45], [17, 42], [16, 37], [16, 20], [17, 14], [20, 8]],
    HULL,
  )
}

/** The planked deck inside the hull, with seams between the planks. */
function paintDeck(p) {
  p.shape([[24, 8], [27, 11], [29, 16], [30, 21], [30, 37], [29, 41], [19, 41], [18, 37], [18, 21], [19, 16], [21, 11]], DECK, { edge: false })
  for (const x of [20, 22, 24, 26, 28]) p.flat(x, 12, x + 1, 37, SEAM)
  for (const [x, y] of [[21, 17], [23, 26], [25, 20], [27, 31], [19, 29], [21, 34], [25, 33]]) p.flat(x, y, x + 1, y + 1, DECK.light)
}

/** The raised deck at the back with its rail, where the captain stands. */
function paintQuarterdeck(p) {
  p.shape([[18, 36], [30, 36], [30, 39], [29, 42], [19, 42], [18, 39]], QUARTERDECK)
  p.flat(19, 37, 29, 38, QUARTERDECK.light)
}

/** Four cannons on each side, poking out of their ports. */
function paintCannons(p) {
  for (const y of [15, 23, 32, 37]) {
    p.flat(16, y, 17, y + 2, PORT)
    p.flat(31, y, 32, y + 2, PORT)
    p.box(13, y, 16, y + 2, CANNON, { edge: false })
    p.box(32, y, 35, y + 2, CANNON, { edge: false })
  }
}

/**
 * A square sail seen from above: a thick white band across the ship. The wind
 * fills it from behind, so its front edge bulges toward the bow.
 */
function paintSail(p, y, halfWidth) {
  const left = 24 - halfWidth
  const right = 24 + halfWidth
  p.flat(left - 1, y + 4, right + 1, y + 5, ROPE) // the yard (pole) the sail hangs from
  p.shape(
    [[left, y + 4], [left + 1, y + 2], [left + 4, y + 1], [24, y], [right - 4, y + 1], [right - 1, y + 2], [right, y + 4], [right - 1, y + 5], [left + 1, y + 5]],
    SAIL,
  )
}

/** The top of a mast, seen from above as a small round post in the middle of its sail. */
function paintMastTop(p, y) {
  p.box(23, y, 25, y + 2, MAST)
}

function paintShip(direction) {
  const p = new TurnedPainter(direction)
  paintHull(p)
  paintDeck(p)
  paintQuarterdeck(p)
  paintCannons(p)
  for (const [y, halfWidth] of [[9, 7], [17, 10], [25, 9]]) {
    paintSail(p, y, halfWidth)
    paintMastTop(p, y + 2)
  }
  p.canvas.outline()
  return p.canvas
}

export function drawShips() {
  for (const direction of Object.keys(TURNS)) savePicture(`ship-${direction}`, paintShip(direction))
}
