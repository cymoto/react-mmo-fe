/**
 * The scholar robes, drawn over the body in every hero pose: brown robes
 * with teal trim and a teal gem, and a pointed hood with teal eyes
 * glinting in the dark (no face shows).
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row)`.
 * The robe and hood shapes are shared with the other robes (see parts/).
 */
import { hood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { drawRobe } from './parts/outfits.mjs'

export const id = 'scholar-robes'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#8a6a48', '#5eead4', { eyes: '#5eead4' })

export function draw(canvas, pose) {
  drawRobe(canvas, pose, LOOK, { head: (c, at) => hood(c, at, LOOK) })
}
