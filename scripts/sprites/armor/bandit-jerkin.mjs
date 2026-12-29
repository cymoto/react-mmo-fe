/**
 * The plain bandit's ragged jerkin, drawn over the body in every hero pose:
 * a patched brown leather vest over grey shirt sleeves and dark trousers (none
 * of it matches), a rope belt, scuffed boots, and a red bandana tied round the
 * head and over the face, with only the eyes glinting through a gap.
 * Bandits only (src/config/banditArmor.ts): no player armor looks like this.
 *
 * Each armor file exports `id` (the armor's id: a gear id, or a bandit armor id) and `draw(canvas, pose, row)`.
 */
import { material } from '../frame.mjs'
import { bandanaHead } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'bandit-jerkin'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#8a5a32', '#3a2a20', { eyes: '#f0e0b0' })
const BANDANA = look('#b83a32', '#e8d8c8', { eyes: '#f0e0b0' })
const SLEEVES = material('#7a8088')
const TROUSERS = material('#3e3a44')
const ROPE = material('#c8a86a')

export const draw = (canvas, pose) => {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => bandanaHead(c, at, BANDANA),
    chestDetails: patchesAndRope,
    sleeves: SLEEVES,
    legs: TROUSERS,
    boots: LOOK.trim,
    gloves: material('#c8b89a'),
  })
}

/** Two patches of other cloth stitched onto the leather, then a rope belt. */
const patchesAndRope = (canvas, pose) => {
  const b = pose.bob
  canvas.rect(19, 24 + b, 21, 26 + b, material('#6a7a4a'), { edge: false })
  canvas.rect(25, 28 + b, 27, 30 + b, material('#8a4a3a'), { edge: false })
  belt(canvas, b, ROPE, ROPE)
}
