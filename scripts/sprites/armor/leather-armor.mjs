/**
 * Leather armor, drawn over the body in every hero pose: brown leather with a
 * dark strap across the chest, a belt with a gold buckle, shoulder pads, dark
 * boots and gloves, and a closed leather helmet with round goggles.
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no helmet, so the hero's face and hair show.
 *
 * Tiers (`options.tier`): its metal is the belt buckle and three studs on the
 * chest strap: they take the tier's colour on Copper to Gold, and on gem tiers
 * they're steel with a gem set in the buckle.
 */
import { leatherHelm } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'
import { buckleIn } from './parts/tierLook.mjs'
import { setGems, tierOf } from '../tierParts.mjs'

export const id = 'leather-armor'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#a86a3c', '#5a3620', { gem: '#e2b848' })

export const draw = (canvas, pose, row, options = {}) => {
  const { headCover = true } = options
  const tier = tierOf(options)
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => leatherHelm(c, at, LOOK),
    headCover,
    chestDetails: (c, p) => strapAndBelt(c, p, tier),
    boots: LOOK.trim,
    gloves: LOOK.trim,
    pads: LOOK.trim,
  })
}

/** A strap from the front shoulder down to the back hip with metal studs, then the belt with its metal buckle (both in the tier's colour). */
const strapAndBelt = (canvas, pose, tier) => {
  const b = pose.bob
  const metal = buckleIn(tier, LOOK.gem)
  canvas.line([28, 23 + b], [19, 32 + b], 2, LOOK.trim, { edge: false })
  canvas.dots([[26, 25 + b], [23, 28 + b], [20, 31 + b]], metal.light)
  belt(canvas, b, LOOK.trim, metal)
  setGems(canvas, [[26, 33 + b]], tier)
}
