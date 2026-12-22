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
 */
import { joints, material, POSES, unit } from '../frame.mjs'

export const id = 'throwing-knives'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const STEEL = material('#c4cad8')
const RED_WRAP = material('#a83a48')
const LEATHER = material('#7a4a2c')

/** Which way the knife in hand points in each frame of the throw: back and up while winding up, then forward. */
const THROW_AIMS = [[-0.4, -1], [0.4, -1], [1, -0.25]]

export function draw(canvas, pose, row) {
  drawSheath(canvas, pose)
  if (row !== 'swing') return
  const index = POSES[row].indexOf(pose)
  if (index < THROW_AIMS.length) drawKnife(canvas, pose.front, THROW_AIMS[index])
  else drawFlyingKnife(canvas, pose.front)
}

/** One knife held at `hand`, its blade pointing along `aim`: a ring pommel, a red grip and a leaf-shaped blade. */
function drawKnife(canvas, hand, aim) {
  const at = ruler(hand, aim)
  canvas.ellipse(...at(-2.5), 1.2, 1.2, STEEL, { edge: false })
  canvas.line(at(-2), at(1), 1.5, RED_WRAP, { edge: false })
  canvas.polygon([at(1, 1), at(3.5, 1.5), at(7, 0), at(3.5, -1.5), at(1, -1)], STEEL, { edge: false })
}

/** The thrown knife, level and well clear of the now-empty hand (the gap is what shows it was let go). */
function drawFlyingKnife(canvas, hand) {
  drawKnife(canvas, [hand[0] + 7, hand[1] - 2], [1, 0])
}

/** A small leather sheath on the back hip with three knife handles poking out of its top. */
function drawSheath(canvas, pose) {
  const [x, y] = joints(pose).backHip
  canvas.rect(x - 5, y - 1, x + 1, y + 2, LEATHER)
  // Each handle is one pixel wide: two red pixels of grip and a steel pommel on top, a pixel apart.
  for (const dx of [-4, -2, 0]) {
    canvas.dots([[x + dx, y - 2], [x + dx, y - 3]], RED_WRAP.base)
    canvas.dots([[x + dx, y - 4]], STEEL.light)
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
function ruler(origin, direction) {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * t + uy * side, origin[1] + uy * t - ux * side]
}
