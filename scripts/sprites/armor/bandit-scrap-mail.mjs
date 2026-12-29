/**
 * The bandit brute's scrap mail, drawn over the body in every hero pose:
 * rusty mail (a checked ring pattern) on the chest, arms and legs, a dented
 * iron pot helm with rivets, a shaggy fur collar, and a dark belt.
 * Bandits only (src/config/banditArmor.ts): no player armor looks like this.
 *
 * Each armor file exports `id` (the armor's id: a gear id, or a bandit armor id) and `draw(canvas, pose, row)`.
 */
import { material, tintMat } from '../frame.mjs'
import { potHelmAndFur } from './parts/heads.mjs'
import { look, ringPattern } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'bandit-scrap-mail'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#9a6a4a', '#6a5040', { steel: '#6a6a72', eyes: '#f08a5a', gem: '#b05a3a' })

export const draw = (canvas, pose) => {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => potHelmAndFur(c, at, LOOK),
    chestDetails: (c, p) => belt(c, p.bob, material('#3a2a20'), LOOK.steel),
    boots: material('#3a2a20'),
    gloves: LOOK.trim,
    pads: LOOK.trim,
  })
  // Last, turn every mail-coloured pixel into rings (as chain mail does; the limbs are shaded, so those count too).
  ringPattern(canvas, [LOOK.main, tintMat(LOOK.main, -0.075), tintMat(LOOK.main, -0.15), tintMat(LOOK.main, -0.25)])
}
