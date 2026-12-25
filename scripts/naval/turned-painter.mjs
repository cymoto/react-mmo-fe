/**
 * A painter for ships seen from above, shared by draw-ships.mjs and draw-ship-kinds.mjs.
 *
 * - A ship is described once, sailing UP (bow at the top), in "ship coordinates"
 *   on a 48 x 48 square.
 * - For the other three directions every point is turned around the middle of the
 *   square before it's painted. Turning the points (not the finished picture) keeps
 *   the light coming from the top left in every picture.
 */
import { Canvas } from '../pixel-canvas.mjs'

/** Every ship picture is this many pixels wide and tall. */
export const SHIP_SIZE = 48

/** How each direction turns a point from the "sailing up" ship onto the canvas. */
export const TURNS = {
  up: ([x, y]) => [x, y],
  right: ([x, y]) => [SHIP_SIZE - y, x],
  down: ([x, y]) => [SHIP_SIZE - x, SHIP_SIZE - y],
  left: ([x, y]) => [y, SHIP_SIZE - x],
}

/** Paints shapes given in ship coordinates onto a canvas turned one way. */
export class TurnedPainter {
  constructor(direction) {
    this.canvas = new Canvas(SHIP_SIZE, SHIP_SIZE)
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
