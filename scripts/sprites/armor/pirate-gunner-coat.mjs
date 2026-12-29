/**
 * A pirate rifleman's clothes, drawn over the body in every hero pose: a long
 * crimson coat with gold buttons and cuffs over a dark shirt, black trousers,
 * tall boots, a bandolier strap across the chest, and a navy bandana over the
 * head and face. Pirates only (src/config/banditArmor.ts): no player armor looks like this.
 *
 * Each armor file exports `id` (the armor's id: a gear id, or a bandit armor id) and `draw(canvas, pose, row)`.
 */
import { material } from '../frame.mjs'
import { bandanaHead } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'pirate-gunner-coat'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#8e2430', '#e2b848', { eyes: '#f0e0b0' })
const BANDANA = look('#24345a', '#e8d8c8', { eyes: '#f0e0b0' })
const STRAP = material('#5a3a22')

export const draw = (canvas, pose) => {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => bandanaHead(c, at, BANDANA),
    chestDetails: buttonsAndStrap,
    legs: material('#26262e'),
    boots: material('#3a2a20'),
    gloves: LOOK.trim,
  })
}

/** A row of gold buttons down the coat, a leather bandolier across it, and a dark belt. */
const buttonsAndStrap = (canvas, pose) => {
  const b = pose.bob
  canvas.line([19, 23 + b], [28, 31 + b], 1.5, STRAP)
  canvas.dots([[22, 24 + b], [22, 27 + b], [22, 30 + b]], LOOK.trim.light)
  belt(canvas, b, STRAP, LOOK.trim)
}
