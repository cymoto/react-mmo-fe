/**
 * The padded vest, drawn over the body in every hero pose: quilted cream
 * cloth with brown stitching, a brown belt with a copper buckle, brown boots,
 * and a cream hood with eyes glinting in the dark (no face shows).
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no hood, just its collar, so the hero's face and hair show.
 */
import { collar, hood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'padded-vest'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#d8c8a4', '#7a5a3a', { gem: '#b07646' })

export function draw(canvas, pose, row, { headCover = true } = {}) {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => hood(c, at, LOOK),
    headCover,
    openHead: (c, at) => collar(c, at, LOOK),
    chestDetails: quilting,
    boots: LOOK.trim,
    pads: LOOK.main,
  })
}

/** Rows of stitches across the chest (that's what makes it look quilted), then the belt. */
function quilting(canvas, pose) {
  const b = pose.bob
  for (const y of [25, 28]) {
    for (let x = 19; x <= 28; x += 2) canvas.set(x, y + b, LOOK.trim.base)
  }
  belt(canvas, b, LOOK.trim, LOOK.gem)
}
