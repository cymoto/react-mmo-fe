/**
 * Shared helpers for the armor sprite files in scripts/sprites/armor/.
 *
 * This folder (parts/) holds no armor of its own: scripts/draw-sprite-sheets.mjs
 * only looks at the .mjs files directly in armor/, so it skips this folder.
 *
 * Every armor is drawn in the same order as the body underneath it (see
 * scripts/sprites/body.mjs), so the layers stack up the same way:
 * back leg, back arm, chest, front leg, then the head and the front arm.
 * When the front arm is raised (winding up a swing) it goes behind the head,
 * otherwise in front of it.
 */
import { material, tint } from '../../frame.mjs'
import { SHADOW } from '../../../pixel-canvas.mjs'

/**
 * Draws an armor's parts in the body's order. `parts` holds one function per part;
 * any part can be left out (robes have no separate legs, for example).
 */
export const drawInBodyOrder = (pose, parts) => {
  parts.backLeg?.()
  parts.backArm?.()
  parts.chest?.()
  parts.frontLeg?.()
  if (pose.raised) parts.frontArm?.()
  parts.head?.()
  if (!pose.raised) parts.frontArm?.()
}

/** The colours one armor uses (the same ones as its still picture in scripts/draw-armor-art.mjs). */
export const look = (main, trim, { eyes = '#e8f4ff', gem = '#5eead4', steel = main } = {}) => {
  return { main: material(main), trim: material(trim), steel: material(steel), eyes, gem: material(gem) }
}

/** A flat near-black "material" for the dark inside of hoods and visors. */
export const darkInside = (edge = SHADOW) => {
  return { base: SHADOW, light: SHADOW, shade: SHADOW, edge }
}

/**
 * Darkens every other 2 x 2 block of the pixels painted in one of `mats`'
 * colours, so chain mail looks like rings. Other parts (a steel helmet, a belt) are left alone.
 */
export const ringPattern = (canvas, mats) => {
  const mail = new Set(mats.flatMap((mat) => [mat.light, mat.base, mat.shade]))
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const color = canvas.pixels[y][x]
      if (mail.has(color) && (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0) canvas.set(x, y, tint(color, -0.14))
    }
  }
}
