/**
 * The cleric robes, drawn over the body in every hero pose: white robes
 * with gold trim and a blue gem, and a pointed hood with pale blue eyes
 * glinting in the dark (no face shows).
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no hood, just the collar, so the hero's face and hair show.
 * The robe and hood shapes are shared with the other robes (see parts/).
 *
 * Tiers (`options.tier`): a robe is cloth, so only its trim, sash gem and collar
 * clasp change: Copper keeps its own trim, Bronze and up take the tier's colour,
 * and gem tiers add small gems along the hem (see parts/tierLook.mjs).
 */
import { collar, hood } from './parts/heads.mjs'
import { look } from './parts/layers.mjs'
import { drawRobe } from './parts/outfits.mjs'
import { robeLookIn } from './parts/tierLook.mjs'
import { tierOf } from '../tierParts.mjs'

export const id = 'cleric-robes'
export const forHeroes = true

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const LOOK = look('#e8ebf3', '#e2b848', { eyes: '#7dd3fc', gem: '#60a5fa' })

export const draw = (canvas, pose, row, options = {}) => {
  const { headCover = true } = options
  const look = robeLookIn(LOOK, tierOf(options))
  drawRobe(canvas, pose, look, { head: (c, at) => hood(c, at, look), headCover, openHead: (c, at) => collar(c, at, look) })
}
