/**
 * The hand mortar that the mortarmen carry (skeleton-mortarman.mjs and
 * troll-mortarman.mjs): a short, fat iron tube with two gold bands, a flared
 * muzzle ring and a dark opening. It's the same shape as the hero's mortar
 * (scripts/sprites/weapons/mortar.mjs and public/art/gear/mortar.svg), but it
 * can be drawn bigger: the troll's mortar uses a larger `size`.
 *
 * This file sits in the parts/ sub-folder on purpose: scripts/draw-sprite-sheets.mjs
 * only loads the .mjs files directly inside enemies/, so a helper here isn't
 * mistaken for an enemy.
 *
 * Everything is drawn along a "ruler" (see mortarRuler below): a line through
 * the middle of the tube. That way the same drawing works at any tilt.
 */
import { material, unit } from '../../frame.mjs'

// Colours from the hero's mortar, so both look like the same kind of gun.
const IRON = material('#4a505e')
const DARK_STEEL = material('#6a7286')
const GOLD = material('#e2b848')
const HOLE = material('#15121e')
const SMOKE = material('#c8ccd6')
const FAR_SMOKE = material('#e1e4ea')
const FLASH = material('#f59e0b')
const FLASH_CORE = '#fde68a'

/**
 * How a mortar is held in one frame:
 * - middle: the middle of the tube, [x, y],
 * - aim: which way the muzzle points, [dx, dy] (up is negative y),
 * - size: 1 for a skeleton's mortar, bigger for the troll's.
 */

/**
 * A ruler laid through the middle of the tube. at(t, side) is the point `t`
 * pixels along it toward the muzzle (negative t goes toward the back end)
 * and `side` pixels to its left. Both are multiplied by `size`, so a bigger
 * mortar keeps the same shape. A negative side is the tube's underside.
 */
export const mortarRuler = ({ middle, aim, size = 1 }) => {
  const [ux, uy] = unit(aim)
  return (t, side = 0) => [middle[0] + (ux * t + uy * side) * size, middle[1] + (uy * t - ux * side) * size]
}

/**
 * The tube itself, from its rounded back end (t = -6) to its muzzle (t = 7).
 * It's 7 pixels across (side -3.5 to 3.5) at size 1: short and fat.
 */
export const drawHandMortar = (canvas, mortar) => {
  const at = mortarRuler(mortar)
  const s = mortar.size ?? 1
  // The rounded back end, then the body of the tube.
  canvas.ellipse(...at(-5), 3.5 * s, 3.5 * s, IRON)
  canvas.polygon([at(-5, 3.5), at(5, 3.5), at(5, -3.5), at(-5, -3.5)], IRON)
  // Two gold bands round the tube.
  for (const t of [-3, 1]) canvas.polygon([at(t, 3.5), at(t + 1, 3.5), at(t + 1, -3.5), at(t, -3.5)], GOLD, { edge: false })
  // The flared muzzle ring, a bit wider than the tube, and the dark opening across its end.
  canvas.polygon([at(4.5, 4.5), at(7, 4.5), at(7, -4.5), at(4.5, -4.5)], DARK_STEEL)
  canvas.polygon([at(6.5, 3), at(7.5, 3), at(7.5, -3), at(6.5, -3)], HOLE, { edge: false })
}

/**
 * Where a hand holds the tube: `t` along it, and `side` across it
 * (-3.5, the default, is the edge of its underside; 0 is the middle line).
 */
export const gripOn = (mortar, t, side = -3.5) => {
  return mortarRuler(mortar)(t, side).map(Math.round)
}

/** The shot going off: a burst of orange fire just past the muzzle, bright yellow in the middle. */
export const drawMuzzleFlash = (canvas, mortar) => {
  const at = mortarRuler(mortar)
  const s = mortar.size ?? 1
  canvas.ellipse(...at(9.5), 3.5 * s, 3 * s, FLASH, { edge: false, flat: true })
  canvas.ellipse(...at(9), 1.8 * s, 1.5 * s, material(FLASH_CORE), { edge: false, flat: true })
  // A few sparks flying out ahead of it.
  canvas.dots([at(13, 0), at(12, 3), at(12, -3)].map((p) => p.map(Math.round)), FLASH.base)
  canvas.dots([at(11, 1)].map((p) => p.map(Math.round)), '#fef3c7')
}

/** Just after the shot: grey puffs of smoke rolling up out of the muzzle, the last one thinner. */
export const drawMortarSmoke = (canvas, mortar) => {
  const at = mortarRuler(mortar)
  const s = mortar.size ?? 1
  const up = (point, rise) => [point[0], point[1] - rise * s]
  canvas.ellipse(...at(9), 2.5 * s, 2.2 * s, SMOKE, { edge: false })
  canvas.ellipse(...up(at(11, 2), 2), 2.2 * s, 2 * s, SMOKE, { edge: false })
  canvas.ellipse(...up(at(12, -1), 5), 1.8 * s, 1.6 * s, FAR_SMOKE, { edge: false })
}

/** The mortar kicked back along its own line by `pixels` (the recoil when it fires). */
export const kickedBack = (mortar, pixels = 1) => {
  const [ux, uy] = unit(mortar.aim)
  return { ...mortar, middle: [mortar.middle[0] - ux * pixels, mortar.middle[1] - uy * pixels] }
}
