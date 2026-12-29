/**
 * A pirate deckhand's clothes, drawn over the body in every hero pose: a blue and
 * white striped shirt, rolled-up sleeves showing tanned arms, patched grey trousers,
 * bare-ish feet in worn shoes, and a black bandana tied over the head and face.
 * Pirates only (src/config/banditArmor.ts): no player armor looks like this.
 *
 * Each armor file exports `id` (the armor's id: a gear id, or a bandit armor id) and `draw(canvas, pose, row)`.
 */
import { material } from '../frame.mjs'
import { bandanaHead } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'pirate-deck-rags'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#e8e2d2', '#2f4f86', { eyes: '#f0e0b0' })
const BANDANA = look('#26262e', '#c8c0b0', { eyes: '#f0e0b0' })
const ARMS = material('#c8875a')
const TROUSERS = material('#6a6a72')
const SASH = material('#8e1f33')

export const draw = (canvas, pose) => {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => bandanaHead(c, at, BANDANA),
    chestDetails: stripesAndSash,
    sleeves: ARMS,
    legs: TROUSERS,
    boots: material('#4a3424'),
    gloves: ARMS,
  })
}

/** Blue stripes across the white shirt, then a red sash for a belt. */
const stripesAndSash = (canvas, pose) => {
  const b = pose.bob
  for (const y of [23, 26, 29]) canvas.rect(18, y + b, 29, y + 1 + b, LOOK.trim, { edge: false })
  belt(canvas, b, SASH, SASH)
}
