/**
 * The cleric robes, drawn over the body in every hero pose: white robes
 * with gold trim and a blue gem, and a pointed hood with pale blue eyes
 * glinting in the dark (no face shows).
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row)`.
 * The robe and hood shapes are shared with the other robes (see parts/).
 */
import { hood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { drawRobe } from './parts/outfits.mjs'

export const id = 'cleric-robes'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#e8ebf3', '#e2b848', { eyes: '#7dd3fc', gem: '#60a5fa' })

export function draw(canvas, pose) {
  drawRobe(canvas, pose, LOOK, { head: (c, at) => hood(c, at, LOOK) })
}
