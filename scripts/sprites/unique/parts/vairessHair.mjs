/**
 * Vairess's own hair (n: long pink hair), drawn on every frame of her sheet by
 * scripts/sprites/unique/vairess.mjs. Her head is smaller than a hero's (she's a fairy, about 70%
 * of a hero's height), so the hair is her own shape, using the hair helpers from scripts/sprites/hair.mjs:
 * 1. long hair falling straight down her back to her waist, ending in a few soft points; it streams
 *    back further when she rushes forward (the punch),
 * 2. a round cap over the skull, with the face cut back out of it,
 * 3. bangs over the forehead,
 * 4. a few strand lines and a shine on top.
 * It's drawn on a canvas of its own and then stamped over her, so cutting the face out of the
 * hair never cuts into her face.
 * All points are offsets from the middle of her head (x to the right, where she faces; y down).
 */
import { Canvas } from '../../frame.mjs'
import { around, erase, shine, strands } from '../../hair.mjs'

/** The long back hair, from the crown down her back to her waist, ending in three soft points. */
const BACK_HAIR = [[-3, -6], [-6.5, -3], [-7.5, 2], [-7, 7], [-7.5, 11], [-7, 15.5], [-5.5, 13.5], [-4.5, 16.5], [-3, 13], [-2, 9], [-1, 5], [0, 1]]
/** Bangs over her forehead: a sweep of points hanging toward her brow, the longest at the front. */
const BANGS = [[-1, -5], [3, -7], [6.5, -4.5], [6, -1], [5.2, -2.6], [4.5, -1.5], [3.4, -3], [1.8, -1.5], [0.5, -3]]
/** The bangs' tips, darker, so the bangs read against her face (the bangs have no dark edge inside the hair). */
const BANG_TIPS = [[6, -1], [4.5, -1.5], [1.8, -1.5]]
/** The strand lines down her back hair. */
const STRANDS = [[[-5, -2], [-6, 12]], [[-3, 0], [-3.5, 12]]]
/** The shine on top of her head. */
const SHINE = [[0, -5], [1, -5], [2, -5], [-1, -4]]
/** How many pixels her hair's ends stream back when she rushes forward (a punch frame with a trail). */
const STREAM = 3

/** Her back hair, its lower half pushed back by `stream` pixels (more the lower it hangs). */
const backHairStreaming = (stream) => {
  return BACK_HAIR.map(([dx, dy]) => [dy > 0 ? dx - (stream * dy) / 16 : dx, dy])
}

/** How far her hair streams back in this pose: only while she rushes forward with a sparkle trail. */
const streamOf = (pose) => {
  return pose.trail ? STREAM : 0
}

/** The hair behind her head and down her back (drawn before her body, so it falls behind it). */
export const drawBackHair = (canvas, [x, y], pose, mat) => {
  canvas.polygon(around(x, y, backHairStreaming(streamOf(pose))), mat)
  strands(canvas, x, y, mat, STRANDS)
}

/** The hair over her head (drawn after her head): cap, face cut out, bangs, shine. */
export const drawHairOver = (canvas, [x, y], mat) => {
  const hair = new Canvas(canvas.width, canvas.height)
  hair.ellipse(x - 0.5, y - 1.5, 7.3, 6.3, mat)
  // Cut the face back out: everything in front of the middle of her head and below her brow.
  erase(hair, around(x, y, [[1, -3], [10, -3], [10, 10], [1, 10]]))
  // No dark edge on the bangs: inside the hair it would draw lines across her head.
  hair.polygon(around(x, y, BANGS), mat, { edge: false })
  hair.dots(around(x, y, BANG_TIPS).map((point) => point.map(Math.round)), mat.shade)
  shine(hair, x, y, mat, SHINE)
  hair.pixels.forEach((line, py) => line.forEach((color, px) => color && canvas.set(px, py, color)))
}
