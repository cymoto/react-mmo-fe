/**
 * Small helpers for drawing a weapon or armor sprite in one gear tier
 * (n's tier art plan, see scripts/tier-art/tierPalette.mjs):
 * - only the metal tips, edges and rims take the tier's colour (Copper's too),
 * - on gem tiers (Onyx and up) small gems are set into the metal as well,
 * - cloth (robes, the padded vest, the combat suit) changes only its trim,
 *   buckles and clasps.
 *
 * Every weapon and armor file's draw() takes an `options` object last; its
 * `tier` says which tier to draw (Copper when it's left out). The sheet script
 * (scripts/draw-sprite-sheets.mjs) draws each tiered item once per tier.
 */
import { TIER_COLORS, isGemTier, tierMaterial } from '../tier-art/tierPalette.mjs'
import { material } from './frame.mjs'

/** The tier an item is drawn in when none is asked for: Copper, its plain sheet. */
export const PLAIN_TIER = 'copper'

/** The tier in a draw call's options (Copper when there's none). */
export const tierOf = (options) => {
  return options?.tier ?? PLAIN_TIER
}

/** The shaded colours for this tier's tips, edges and rims: { base, light, shade, edge }. */
export const edgeMaterial = (tier) => {
  return tierMaterial(tier)
}

/** The colour of the small gems set into the metal on a gem tier, or null on a metal tier (Copper to Gold). */
export const gemColor = (tier) => {
  return isGemTier(tier) ? TIER_COLORS[tier] : null
}

/** The gem's colour as a material (for a gem drawn as a little shape, like a clasp), or `fallback` on a metal tier. */
export const gemMaterial = (tier, fallback) => {
  const color = gemColor(tier)
  return color ? material(color) : fallback
}

/**
 * Sets one-pixel gems at `points` (rounded to whole pixels), only on gem tiers.
 * Each gem is the gem's colour; nothing is drawn on Copper to Gold.
 */
export const setGems = (canvas, points, tier) => {
  const color = gemColor(tier)
  if (!color) return
  canvas.dots(points.map(([x, y]) => [Math.round(x), Math.round(y)]), color)
}

/**
 * A one-pixel line in one colour from one point to another (a cutting edge,
 * a rim). It steps in half pixels so a slanted line has no gaps.
 */
export const edgeLine = (canvas, [x0, y0], [x1, y1], color) => {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1
  for (let i = 0; i <= steps; i++) canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color)
}
