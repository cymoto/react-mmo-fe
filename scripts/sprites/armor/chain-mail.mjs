/**
 * Chain mail, drawn over the body in every hero pose: grey mail (a checked
 * ring pattern) on the chest, arms and legs, a dark belt with a blue gem
 * buckle, and a round steel helmet with a nose guard over a mail hood, with
 * eyes glinting in the dark under the brim.
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no helmet or mail hood, just a mail collar round the neck, so the hero's face and hair show.
 *
 * Tiers (`options.tier`): the metal rim along the bottom of the hero's mail collar
 * takes the tier's colour (a gem tier's gem colour), and so does the belt buckle on
 * Copper to Gold. On gem tiers the buckle is steel with a gem set in it, and two
 * small gems are set into the mail above the collar's rim.
 */
import { tintMat } from '../frame.mjs'
import { chainHelm, mailCollar } from './parts/heads.mjs'
import { look, ringPattern } from './parts/layers.mjs'
import { belt, drawSuit } from './parts/outfits.mjs'
import { buckleIn } from './parts/tierLook.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'chain-mail'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#aab2c4', '#6a7080', { steel: '#cfd5e2', gem: '#60a5fa' })

export const draw = (canvas, pose, row, options = {}) => {
  const { headCover = true } = options
  const tier = tierOf(options)
  const metal = buckleIn(tier, LOOK.gem)
  drawSuit(canvas, pose, LOOK, {
    head: (c, at) => chainHelm(c, at, LOOK),
    headCover,
    openHead: (c, at) => {
      mailCollar(c, at, LOOK)
      collarRim(c, at, tier)
    },
    chestDetails: (c, p) => {
      belt(c, p.bob, LOOK.trim, metal)
      setGems(c, [[26, 33 + p.bob]], tier)
    },
    boots: LOOK.trim,
    gloves: LOOK.steel,
  })
  // Last, turn every mail-coloured pixel (chest, limbs, hood) into rings.
  // drawSuit shades the limbs darker (see its frontShade and backShade), so those colours count as mail too.
  ringPattern(canvas, [LOOK.main, tintMat(LOOK.main, -0.075), tintMat(LOOK.main, -0.15), tintMat(LOOK.main, -0.25)])
}

/**
 * The metal rim along the bottom of the hero's mail collar, in the tier's colour (the gem's on
 * gem tiers), with two small gems set into the mail just above it on gem tiers. The rings
 * (ringPattern) only darken mail-coloured pixels, so the rim and gems stay solid.
 */
const collarRim = (canvas, [hx, hy], tier) => {
  canvas.rect(hx - 9, hy + 10, hx + 9, hy + 10, edgeMaterial(tier), { edge: false })
  setGems(canvas, [[hx - 4, hy + 9], [hx + 4, hy + 9]], tier)
}
