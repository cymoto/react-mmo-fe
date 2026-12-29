/**
 * The combat suit, drawn over the body in every hero pose: a tight-fitting
 * brown suit (n: "tight fitting brown but with a hood") with darker seams
 * down the chest and limbs, a thin belt, dark brown gloves and boots, and a
 * snug rounded hood with eyes glinting in the dark (no face shows).
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no hood, just its neck wrap, so the hero's face and hair show.
 *
 * Tiers (`options.tier`): it's cloth, so only its buckle and the neck wrap's clasp
 * change: Copper keeps its own plain buckle, Bronze to Gold take the tier's
 * colour, and on gem tiers they're steel with a gem set in each.
 */
import { joints } from '../frame.mjs'
import { neckWrap, snugHood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'
import { buckleIn, isPlainCloth } from './parts/tierLook.mjs'
import { setGems, tierOf } from '../tierParts.mjs'

export const id = 'combat-suit'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#7a5234', '#4a3020')

export const draw = (canvas, pose, row, options = {}) => {
  const { headCover = true } = options
  const tier = tierOf(options)
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => snugHood(c, at, LOOK),
    headCover,
    openHead: (c, at) => {
      neckWrap(c, at, LOOK)
      neckClasp(c, at, tier)
    },
    chestDetails: (c, p) => seams(c, p, tier),
    boots: LOOK.trim,
    gloves: LOOK.trim,
    // Tight-fitting: the limbs are drawn thinner than other suits, close to the body's own.
    slim: true,
  })
}

/** A dark seam down the chest, a thin belt (its buckle in the tier's colour), and a seam stitch at each knee. */
const seams = (canvas, pose, tier) => {
  const b = pose.bob
  canvas.rect(24, 23 + b, 24, 31 + b, { ...LOOK.main, base: LOOK.main.shade, light: LOOK.main.shade }, { edge: false })
  belt(canvas, b, LOOK.trim, buckleIn(tier, LOOK.main, { cloth: true }))
  setGems(canvas, [[26, 33 + b]], tier)
  kneeSeams(canvas, pose)
}

/** A small clasp on the front of the neck wrap, from Bronze up: two pixels of the tier's metal, one a gem on gem tiers. */
const neckClasp = (canvas, [hx, hy], tier) => {
  if (isPlainCloth(tier)) return
  canvas.dots([[hx + 3, hy + 9], [hx + 4, hy + 9]], buckleIn(tier, LOOK.trim).light)
  setGems(canvas, [[hx + 3, hy + 9]], tier)
}

/** One dark pixel at each knee (halfway between hip and foot), where the suit's seams cross. */
const kneeSeams = (canvas, pose) => {
  const j = joints(pose)
  for (const [hip, foot] of [[j.backHip, pose.feet[1]], [j.frontHip, pose.feet[0]]]) {
    canvas.dots([[Math.round((hip[0] + foot[0]) / 2 + 1), Math.round((hip[1] + foot[1]) / 2)]], LOOK.trim.base)
  }
}
