/**
 * Leather armor, drawn over the body in every hero pose: brown leather with a
 * dark strap across the chest, a belt with a gold buckle, shoulder pads, dark
 * boots and gloves, and a closed leather helmet with round goggles.
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no helmet, so the hero's face and hair show.
 */
import { leatherHelm } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'leather-armor'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#a86a3c', '#5a3620', { gem: '#e2b848' })

export function draw(canvas, pose, row, { headCover = true } = {}) {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => leatherHelm(c, at, LOOK),
    headCover,
    chestDetails: strapAndBelt,
    boots: LOOK.trim,
    gloves: LOOK.trim,
    pads: LOOK.trim,
  })
}

/** A strap from the front shoulder down to the back hip, then the belt with its gold buckle. */
function strapAndBelt(canvas, pose) {
  const b = pose.bob
  canvas.line([28, 23 + b], [19, 32 + b], 2, LOOK.trim, { edge: false })
  belt(canvas, b, LOOK.trim, LOOK.gem)
}
