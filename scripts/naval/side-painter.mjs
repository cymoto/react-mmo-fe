/**
 * A painter for ships seen from the side in a 3/4 view, used by draw-ship-kinds.mjs.
 *
 * - Every ship picture is 48 wide and 72 tall, with the bow pointing RIGHT.
 *   The bottom 48 x 48 is the ship's own tile (the hull and waterline sit there);
 *   the top 24 rows are the masts and sails sticking up over the tile above.
 * - The battle screen mirrors the picture (CSS scaleX(-1)) for a ship facing left,
 *   so only one picture per kind is needed.
 * - It's a thin wrapper round the shared pixel Canvas (scripts/pixel-canvas.mjs),
 *   plus recolorRows(), which repaints some rows of one part in another colour
 *   (the plank seams and the painted stripe along the hull).
 */
import { Canvas } from '../pixel-canvas.mjs'

/** How wide every side-view ship picture is (one tile). */
export const SIDE_WIDTH = 48

/** How tall every side-view ship picture is: its own tile plus half a tile of mast above. */
export const SIDE_HEIGHT = 72

/** The first row of the ship's own tile (rows above it stick up over the tile above). */
export const TILE_TOP = SIDE_HEIGHT - SIDE_WIDTH

/** A material made of one colour (for ropes, seams and other flat bits). */
export const flatColour = (color) => {
  return { base: color, light: color, shade: color, edge: color }
}

/** Paints shapes onto one 48 x 72 picture of a ship facing right. */
export class SidePainter {
  constructor() {
    this.canvas = new Canvas(SIDE_WIDTH, SIDE_HEIGHT)
  }

  /** A filled, shaded shape through these corner points (light comes from the top left). */
  shape(points, mat, options) {
    this.canvas.polygon(points, mat, options)
  }

  /** A box covering the pixels from (x0, y0) up to, not including, (x1, y1). */
  box(x0, y0, x1, y1, mat, options) {
    this.shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], mat, options)
  }

  /** Flat single-colour pixels with no shading or edge (seams, ropes, lights). */
  flat(x0, y0, x1, y1, color) {
    this.box(x0, y0, x1, y1, flatColour(color), { edge: false, flat: true })
  }

  /** A thick straight line between two points (a mast, a yard, a bowsprit). */
  line(from, to, width, mat, options) {
    this.canvas.line(from, to, width, mat, options)
  }

  /**
   * Repaints the rows from y0 up to (not including) y1: every pixel that has one of the
   * `from` material's colours gets the matching colour of the `to` material.
   * Pixels of other parts (ports, sails, the deck) are left alone.
   */
  recolorRows(y0, y1, from, to) {
    const swap = new Map([
      [from.base, to.base],
      [from.light, to.light],
      [from.shade, to.shade],
      [from.edge, to.edge],
    ])
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < SIDE_WIDTH; x++) {
        const color = this.canvas.pixels[y]?.[x]
        if (swap.has(color)) this.canvas.set(x, y, swap.get(color))
      }
    }
  }
}
