/**
 * The bandit archer's hooded scout's wrap, drawn over the body in every hero
 * pose: a ragged moss-green wrap and hood with a torn collar, a tan scarf
 * pulled over the face under the eyes, a quiver strap across the chest, and
 * brown cloth wraps on the hands and legs.
 * Bandits only (src/config/banditArmor.ts): no player armor looks like this.
 *
 * Each armor file exports `id` (the armor's id: a gear id, or a bandit armor id) and `draw(canvas, pose, row)`.
 */
import { material } from '../frame.mjs'
import { raggedHood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { drawSuit } from './parts/outfits.mjs'

export const id = 'bandit-scout-wrap'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#4f6b3a', '#a89470', { eyes: '#e8f0a0', gem: '#8a6a48' })
const WRAPS = material('#8a6a48')

export const draw = (canvas, pose) => {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => raggedHood(c, at, LOOK),
    chestDetails: quiverStrapAndHem,
    legs: WRAPS,
    gloves: WRAPS,
    boots: material('#4a3a2a'),
  })
}

/** The quiver strap from the front shoulder down to the back hip, and a torn, jagged hem at the waist. */
const quiverStrapAndHem = (canvas, pose) => {
  const b = pose.bob
  canvas.line([28, 23 + b], [19, 33 + b], 1.5, material('#5a3a22'), { edge: false })
  for (const x of [19, 22, 25, 28]) canvas.dots([[x, 35 + b], [x + 1, 35 + b], [x, 36 + b]], LOOK.main.shade)
}
