/**
 * Throwing knives: small leaf-shaped steel blades with red-wrapped handles.
 *
 * - Three spare knives always sit in a leather sheath on the back hip, handles up.
 * - It attacks with the swing row, as an overhand throw: one more knife is in
 *   the front hand, tipped back as the arm winds up behind the head, pointing
 *   forward as the arm comes over, and in the last frame it has left the hand
 *   and flies off to the right. (Throwing isn't shooting, so it has no shoot rows.)
 * - Everywhere else the hand is empty (the knives are on the belt).
 *
 * Colours match its still picture (public/art/gear/throwing-knives.svg, drawn
 * by scripts/draw-weapon-art.mjs).
 *
 * Tiers: the point of the knife in hand takes the tier's colour, and so do the
 * metal caps on the three handles in the sheath (so the tier shows when idle).
 * On gem tiers the ring pommel of the knife in hand holds a small gem.
 * draw(canvas, pose, row, options) takes the tier in options.tier (see scripts/sprites/tierParts.mjs).
 */
import { joints, material, POSES, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'throwing-knives'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const STEEL = material('#c4cad8')
const RED_WRAP = material('#a83a48')
const LEATHER = material('#7a4a2c')

/** Which way the knife in hand points in each frame of the throw: back and up while winding up, then forward. */
const THROW_AIMS = [[-0.4, -1], [0.4, -1], [1, -0.25]]

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  drawSheath(canvas, pose, tier)
  if (row !== 'swing') return
  const index = POSES[row].indexOf(pose)
  if (index < THROW_AIMS.length) drawKnife(canvas, pose.front, THROW_AIMS[index], tier)
  else drawFlyingKnife(canvas, pose.front, tier)
}

/** One knife held at `hand`, its blade pointing along `aim`: a ring pommel, a red grip and a leaf-shaped blade with a tier-coloured point. */
const drawKnife = (canvas, hand, aim, tier) => {
  const at = ruler(hand, aim)
  canvas.ellipse(...at(-2.5), 1.2, 1.2, STEEL, { edge: false })
  setGems(canvas, [at(-2.5)], tier)
  canvas.line(at(-2), at(1), 1.5, RED_WRAP, { edge: false })
  canvas.polygon([at(1, 1), at(3.5, 1.5), at(7, 0), at(3.5, -1.5), at(1, -1)], STEEL, { edge: false })
  canvas.polygon([at(4, 1.2), at(7, 0), at(4, -1.2)], edgeMaterial(tier), { edge: false })
}

/** The thrown knife, level and well clear of the now-empty hand (the gap is what shows it was let go). */
const drawFlyingKnife = (canvas, hand, tier) => {
  drawKnife(canvas, [hand[0] + 7, hand[1] - 2], [1, 0], tier)
}

/** A small leather sheath on the back hip with three knife handles poking out of its top. */
const drawSheath = (canvas, pose, tier) => {
  const [x, y] = joints(pose).backHip
  canvas.rect(x - 5, y - 1, x + 1, y + 2, LEATHER)
  // Each handle is one pixel wide: two red pixels of grip and a metal cap on top, a pixel apart.
  // The caps take the tier's colour (a gem's on gem tiers), so the tier shows even when the hand is empty.
  for (const dx of [-4, -2, 0]) {
    canvas.dots([[x + dx, y - 2], [x + dx, y - 3]], RED_WRAP.base)
    canvas.dots([[x + dx, y - 4]], edgeMaterial(tier).light)
  }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from `origin` along `direction`. at(t, side) is the point `t`
 * pixels along it and `side` pixels to its left. Drawing along a ruler means
 * the same knife works at any angle.
 */
const ruler = (origin, direction) => {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * t + uy * side, origin[1] + uy * t - ux * side]
}
