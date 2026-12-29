/**
 * The parts of a weapon picture that change with its tier (n's tier art plan).
 *
 * A weapon isn't tinted as a whole any more. Instead:
 * - Its tips and edges (blade edges and points, arrow and spear tips, the
 *   hammer's faces, the mace's flanges, the mortar's muzzle) take the tier's
 *   colour. On Copper to Gold that's the metal's colour; on gem tiers it's the gem's.
 * - On gem tiers, small gems are also set into its metal fittings (guards,
 *   pommels, bands), which keep today's colour.
 * Everything else (wood, leather, wraps, the big decorative gems) is the same in every tier.
 *
 * Each weapon's drawing gets a "look" for its tier, made by tierLook():
 *   { tier, tip, gem }
 * - tip: the shaded colours for the tips and edges (see material() in scripts/pixel-canvas.mjs).
 * - gem: the gem's colour on gem tiers, or null on the four metal tiers (no gems to set).
 */
import { tint } from '../pixel-canvas.mjs'
import { TIER_COLORS, isGemTier, tierMaterial } from '../tier-art/tierPalette.mjs'
import { pen } from './tools.mjs'

/** The tier-dependent colours a weapon drawing needs (see the comment at the top). */
export const tierLook = (tier) => {
  return { tier, tip: tierMaterial(tier), gem: isGemTier(tier) ? TIER_COLORS[tier] : null }
}

/**
 * The cutting edges and point of a blade, in the tier's colour. Call it right
 * after blade() in tools.mjs, with the same numbers. The blade is drawn first in
 * steel, then this paints over it. The point is the triangle from the "shoulder" (where the blade
 * starts to narrow) to the tip. On blades wide enough, a thin strip runs down
 * each side from the guard to the shoulder too, with a lighter line on the lit side.
 */
export const tierBladeEdges = (canvas, f, from, to, width, look) => {
  const half = width / 2
  const shoulder = to - width * 1.4
  canvas.polygon(f.points([[shoulder - 1, half], [to, 0], [shoulder - 1, -half]]), look.tip)
  if (width < 6) return
  const strip = Math.min(1.8, width / 5)
  for (const side of [1, -1]) {
    canvas.polygon(f.points([[from + 1, side * half], [shoulder, side * half], [shoulder, side * (half - strip)], [from + 1, side * (half - strip)]]), look.tip, { edge: false, flat: true })
  }
  pen(canvas, f.at(from + 2, half - 0.6), f.at(shoulder, half - 0.6), look.tip.light)
  pen(canvas, f.at(from + 2, -half + 0.6), f.at(shoulder, -half + 0.6), look.tip.shade)
}

/** A shape (a list of [x, y] points) filled with the tier's tip colour: an arrowhead, a spear point, a hammer face. */
export const tierTip = (canvas, points, look, options) => {
  canvas.polygon(points, look.tip, options)
}

/**
 * Small gems set into the metal at each [x, y] point, on gem tiers only (on
 * metal tiers this draws nothing). Each gem is a tiny diamond: a white shine
 * at the top, its light side up and left, its dark side down and right.
 */
export const setGems = (canvas, look, points) => {
  if (!look.gem) return
  for (const [x, y] of points) smallGem(canvas, Math.round(x - 0.5), Math.round(y - 0.5), look.gem)
}

/** One tiny 3 x 3 diamond gem centred on pixel (x, y), with a dark setting around its corners. */
const smallGem = (canvas, x, y, color) => {
  const setting = tint(color, -0.6)
  canvas.dots([[x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]], setting)
  canvas.dots([[x, y]], color)
  canvas.dots([[x - 1, y], [x, y - 1]], tint(color, 0.45))
  canvas.dots([[x + 1, y], [x, y + 1]], tint(color, -0.3))
  canvas.dots([[x - 1, y - 1]], '#ffffff')
}
