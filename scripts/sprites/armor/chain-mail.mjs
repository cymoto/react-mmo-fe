/**
 * Chain mail, drawn over the body in every hero pose: grey mail (a checked
 * ring pattern) on the chest, arms and legs, a dark belt with a blue gem
 * buckle, and a round steel helmet with a nose guard over a mail hood, with
 * eyes glinting in the dark under the brim.
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no helmet or mail hood, just a mail collar round the neck, so the hero's face and hair show.
 */
import { tintMat } from '../frame.mjs'
import { chainHelm, mailCollar } from './parts/heads.mjs'
import { look, ringPattern } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'

export const id = 'chain-mail'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#aab2c4', '#6a7080', { steel: '#cfd5e2', gem: '#60a5fa' })

export function draw(canvas, pose, row, { headCover = true } = {}) {
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => chainHelm(c, at, LOOK),
    headCover,
    openHead: (c, at) => mailCollar(c, at, LOOK),
    chestDetails: (c, p) => belt(c, p.bob, LOOK.trim, LOOK.gem),
    boots: LOOK.trim,
    gloves: LOOK.steel,
  })
  // Last, turn every mail-coloured pixel (chest, limbs, hood) into rings.
  // drawSuit shades the limbs darker (see its frontShade and backShade), so those colours count as mail too.
  ringPattern(canvas, [LOOK.main, tintMat(LOOK.main, -0.075), tintMat(LOOK.main, -0.15), tintMat(LOOK.main, -0.25)])
}
