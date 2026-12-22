/**
 * A sword and shield: a gold-and-blue sword in the front hand, pointing the
 * way the pose aims, and a blue kite shield with a gold rim and a teal cross
 * on the back arm. The shield is drawn first so the sword passes over it, and
 * it stays held up in front of the body in every pose, so it's always visible.
 * Colours match its still picture, public/art/gear/sword-and-shield.svg.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, material, unit } from '../frame.mjs'

export const id = 'sword-and-shield'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const GOLD = material('#e2b848')
const WRAP = material('#3a5aa8')
const STEEL = material('#c4cad8')
const SHIELD_FACE = material('#2e4f9e')
const TEAL = '#5eead4'
const SHINE = '#ffffff'

/** How long the sword's blade is (a little shorter than the short sword's 14). */
const BLADE_LENGTH = 12

export function draw(canvas, pose) {
  drawShield(canvas, pose.back)
  drawSword(canvas, pose.front, unit(pose.aim))
}

/** A point `t` pixels from `start` along a direction, and `side` pixels across it. */
function along(start, [dx, dy], t, side = 0) {
  return [start[0] + dx * t - dy * side, start[1] + dy * t + dx * side]
}

// ---------------------------------------------------------------------------
// The sword (front hand)
// ---------------------------------------------------------------------------

/** Grip and pommel behind the hand, blade in front, and the gold guard across them. */
function drawSword(canvas, hand, dir) {
  canvas.line(along(hand, dir, -3), along(hand, dir, 2), 2.5, WRAP)
  canvas.ellipse(...along(hand, dir, -3.5), 1.3, 1.3, GOLD, { edge: false })
  canvas.line(along(hand, dir, 2), along(hand, dir, reachInFrame(hand, dir, 2 + BLADE_LENGTH, 1)), 2.6, STEEL)
  canvas.line(along(hand, dir, 2, -3), along(hand, dir, 2, 3), 2, GOLD)
}

// ---------------------------------------------------------------------------
// The shield (back arm)
// ---------------------------------------------------------------------------

/**
 * The kite shield, strapped to the back arm with its middle a little in front
 * of the back hand: flat on top, pointed at the bottom.
 */
function drawShield(canvas, backHand) {
  const cx = backHand[0] + 1
  const cy = backHand[1] - 1
  canvas.polygon(kite(cx, cy, 5.5, 7, 9), GOLD)
  canvas.polygon(kite(cx, cy, 4, 5.5, 7), SHIELD_FACE)
  drawEmblem(canvas, Math.round(cx), Math.round(cy))
}

/** The corners of a kite shape centred on (cx, cy): `top` above the middle, `bottom` below it. */
function kite(cx, cy, halfWidth, top, bottom) {
  return [
    [cx - halfWidth, cy - top],
    [cx + halfWidth, cy - top],
    [cx + halfWidth, cy + 1],
    [cx, cy + bottom],
    [cx - halfWidth, cy + 1],
  ]
}

/** The teal cross on the shield's face, with a white gem where its lines meet. */
function drawEmblem(canvas, x, y) {
  const cross = []
  for (let i = -4; i <= 5; i++) cross.push([x, y + i])
  for (let i = -2; i <= 2; i++) cross.push([x + i, y - 1])
  canvas.dots(cross, TEAL)
  canvas.dots([[x, y - 1]], SHINE)
}

/**
 * How far along `dir` from `start` the weapon can reach, up to `wanted`,
 * while staying `margin` pixels inside the frame. In the raised swing frames
 * the hand is near the top, so a full-length weapon would poke out of the
 * frame and be cut off; this shortens it just enough for those frames.
 */
function reachInFrame(start, dir, wanted, margin) {
  const inside = ([x, y]) => x >= margin && y >= margin && x <= FRAME - 1 - margin && y <= FRAME - 1 - margin
  let t = wanted
  while (t > 4 && !inside(along(start, dir, t))) t -= 0.5
  return t
}
