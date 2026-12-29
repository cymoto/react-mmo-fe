/**
 * Draws ship-deck.svg (160 x 48): a long side view of a ship's deck for the
 * rifle card. The card shows two of these (the second one mirrored) and stands
 * each ship's riflemen on them.
 *
 * From top to bottom:
 * - the mast in the middle, with ropes (shrouds) running down to the rail,
 * - the far rail (the wooden wall on the other side of the deck),
 * - the deck floor, rows 24 to 33: the riflemen stand here, feet on about row 32,
 * - the near side of the hull with its rail, a painted stripe and closed gun ports.
 * A few barrels and a crate sit near the two ends so the middle stays free.
 */
import { Canvas, material } from '../pixel-canvas.mjs'
import { savePicture } from './naval-canvas.mjs'

const WIDTH = 160
const HEIGHT = 48

const WALL = material('#7a5230') // the far rail
const FLOOR = material('#b0814f') // deck planks
const HULL = material('#6b4426') // near hull side
const STRIPE = material('#c99a2e') // painted stripe along the hull
const MAST = material('#5a3a20')
const BARREL = material('#9a6c3e')
const HOOP = '#3a3f4b'
const ROPE = '#8c7a5b'
const PORT = '#1b1f2a'

/** One flat pixel colour (no shading) over a box of pixels, ends included. */
const flat = (canvas, x0, y0, x1, y1, color) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) canvas.set(x, y, color)
}

/** The mast standing in the middle, with ropes slanting down to the rail on both sides. */
const paintMast = (canvas) => {
  for (const [from, to] of [[[79, 0], [52, 14]], [[80, 0], [108, 14]], [[79, 4], [62, 14]], [[80, 4], [98, 14]]]) {
    canvas.line(from, to, 1, { base: ROPE, light: ROPE, shade: ROPE, edge: ROPE }, { edge: false, flat: true })
  }
  canvas.rect(76, 0, 83, 30, MAST)
  flat(canvas, 75, 26, 84, 30, MAST.edge) // the collar where the mast meets the deck
}

/** The far rail: a wooden wall with a lighter cap and posts. */
const paintFarRail = (canvas) => {
  flat(canvas, 0, 14, WIDTH - 1, 23, WALL.base)
  flat(canvas, 0, 22, WIDTH - 1, 23, WALL.shade) // shadow where the wall meets the floor
  flat(canvas, 0, 13, WIDTH - 1, 14, WALL.light)
  for (let x = 6; x < WIDTH; x += 16) flat(canvas, x, 15, x + 1, 23, WALL.shade)
}

/** The deck floor: long planks with their joins staggered. */
const paintFloor = (canvas) => {
  flat(canvas, 0, 24, WIDTH - 1, 33, FLOOR.base)
  flat(canvas, 0, 24, WIDTH - 1, 24, FLOOR.shade) // shadow under the far rail
  for (const y of [26, 29, 32]) flat(canvas, 0, y, WIDTH - 1, y, FLOOR.shade)
  for (let x = 10; x < WIDTH; x += 24) {
    flat(canvas, x, 24, x, 25, FLOOR.shade)
    flat(canvas, x + 12, 27, x + 12, 28, FLOOR.shade)
    flat(canvas, x + 6, 30, x + 6, 31, FLOOR.shade)
  }
}

/** The near side of the hull: its top rail, planks, a painted stripe and closed gun ports. */
const paintHullSide = (canvas) => {
  flat(canvas, 0, 34, WIDTH - 1, HEIGHT - 1, HULL.base)
  flat(canvas, 0, 34, WIDTH - 1, 35, HULL.light)
  for (const y of [38, 43, 46]) flat(canvas, 0, y, WIDTH - 1, y, HULL.shade)
  flat(canvas, 0, 39, WIDTH - 1, 41, STRIPE.base)
  flat(canvas, 0, 39, WIDTH - 1, 39, STRIPE.light)
  for (let x = 14; x < WIDTH; x += 32) {
    flat(canvas, x, 39, x + 5, 44, PORT)
    flat(canvas, x + 1, 40, x + 4, 43, HULL.shade) // the closed port lid
  }
}

/**
 * A barrel standing on the deck (9 wide, 12 tall): fatter in the middle, lit
 * on its left, with dark iron hoops near the top and bottom.
 */
const paintBarrel = (canvas, x, bottom) => {
  const halfWidths = [3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3] // top row to bottom row
  halfWidths.forEach((half, row) => {
    const y = bottom - 11 + row
    flat(canvas, x + 4 - half, y, x + 4 + half, y, BARREL.base)
    canvas.set(x + 4 - half, y, BARREL.edge)
    canvas.set(x + 5 - half, y, BARREL.light)
    canvas.set(x + 3 + half, y, BARREL.shade)
    canvas.set(x + 4 + half, y, BARREL.edge)
  })
  flat(canvas, x + 1, bottom - 11, x + 7, bottom - 11, BARREL.light) // the lid
  for (const y of [bottom - 9, bottom - 2]) flat(canvas, x, y, x + 8, y, HOOP)
}

/** A small wooden crate. */
const paintCrate = (canvas, x, bottom) => {
  canvas.rect(x, bottom - 7, x + 8, bottom, WALL)
  flat(canvas, x + 1, bottom - 4, x + 7, bottom - 4, WALL.edge)
}

export const drawDeck = () => {
  const canvas = new Canvas(WIDTH, HEIGHT)
  paintFarRail(canvas)
  paintMast(canvas) // after the rail, so the mast stands in front of it
  paintFloor(canvas)
  paintHullSide(canvas)
  paintBarrel(canvas, 2, 31)
  paintCrate(canvas, 12, 31)
  paintBarrel(canvas, 148, 31)
  paintBarrel(canvas, 139, 32)
  savePicture('ship-deck', canvas)
}
