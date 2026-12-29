/**
 * The bandit musketeer's shadow suit (the old combat suit, now bandits only),
 * drawn over the body in every hero pose: a close-fitting dark suit with teal
 * seams, knee pads and belt, and a hood with a glowing teal visor slit in place of a face.
 *
 * Each armor file exports `id` (the armor's id: a gear id, or a bandit armor id
 * from src/config/banditArmor.ts) and `draw(canvas, pose, row)`.
 */
import { joints } from '../frame.mjs'
import { hood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'bandit-shadow-suit'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#363d4a', '#5eead4')

export const draw = (canvas, pose) => {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => hood(c, at, LOOK, { visor: true }),
    chestDetails: tealSeams,
    // The suit is so dark that its front limbs are drawn lighter, not darker, to show up.
    frontShade: 0.18,
    backShade: -0.1,
  })
}

/** Teal seams: one down the chest, a belt, and a pad on each knee. */
const tealSeams = (canvas, pose) => {
  const b = pose.bob
  canvas.rect(26, 23 + b, 26, 31 + b, LOOK.trim, { edge: false })
  belt(canvas, b, LOOK.trim, LOOK.trim)
  kneePads(canvas, pose)
}

/** A small teal dot halfway down each leg (between hip and foot). */
const kneePads = (canvas, pose) => {
  const j = joints(pose)
  for (const [hip, foot] of [[j.backHip, pose.feet[1]], [j.frontHip, pose.feet[0]]]) {
    const knee = [Math.round((hip[0] + foot[0]) / 2 + 1), Math.round((hip[1] + foot[1]) / 2)]
    canvas.dots([knee, [knee[0], knee[1] + 1]], LOOK.trim.light)
  }
}
