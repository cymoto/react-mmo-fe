/**
 * The padded vest, drawn over the body in every hero pose: quilted cream
 * cloth with brown stitching, a brown belt with a copper buckle, brown boots,
 * and a cream hood with eyes glinting in the dark (no face shows).
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no hood, just its collar, so the hero's face and hair show.
 *
 * Tiers (`options.tier`): it's cloth, so only the collar (its trim), the belt
 * buckle and the collar's clasp change: Copper keeps its own colours, Bronze to
 * Gold take the tier's colour, and gem tiers have a gem-coloured collar and clasp
 * and a steel buckle with a gem set in it.
 */
import { collar, hood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'
import { buckleIn, isPlainCloth } from './parts/tierLook.mjs'
import { edgeMaterial, gemMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'padded-vest'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#d8c8a4', '#7a5a3a', { gem: '#b07646' })

export const draw = (canvas, pose, row, options = {}) => {
  const { headCover = true } = options
  const tier = tierOf(options)
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => hood(c, at, LOOK),
    headCover,
    openHead: (c, at) => collar(c, at, collarLookIn(tier)),
    chestDetails: (c, p) => quilting(c, p, tier),
    boots: LOOK.trim,
    pads: LOOK.main,
  })
}

/** The collar's colours in a tier: its trim takes the tier's colour and its clasp the tier's gem on gem tiers. */
const collarLookIn = (tier) => {
  if (isPlainCloth(tier)) return LOOK
  const trim = edgeMaterial(tier)
  return { ...LOOK, trim, gem: gemMaterial(tier, trim) }
}

/** Rows of stitches across the chest (that's what makes it look quilted), then the belt, its buckle in the tier's colour. */
const quilting = (canvas, pose, tier) => {
  const b = pose.bob
  for (const y of [25, 28]) {
    for (let x = 19; x <= 28; x += 2) canvas.set(x, y + b, LOOK.trim.base)
  }
  belt(canvas, b, LOOK.trim, buckleIn(tier, LOOK.gem, { cloth: true }))
  setGems(canvas, [[26, 33 + b]], tier)
}
