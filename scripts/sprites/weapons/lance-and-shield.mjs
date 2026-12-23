/**
 * A lance and shield: a long wooden lance with a steel point in the front
 * hand, and a blue kite shield with a gold rim and a teal cross on the back
 * arm. The shield is drawn first so the lance passes over it, and it stays
 * held up in front of the body in every pose, so it's always visible.
 * Colours match its still picture, public/art/gear/lance-and-shield.svg.
 *
 * How the lance is held:
 * - Walking about (idle, walk): couched, tucked under the arm and pointing
 *   forward and a little up, its butt behind the hand.
 * - Attacking (the swing row): it doesn't chop like a sword. It's raised
 *   (frames 1 and 2), then driven straight forward in a thrust (frame 3),
 *   then brought back to the couched hold (frame 4).
 * - Casting: held up high and leaning forward, like a standard.
 *
 * A real lance is far longer than a hero is tall, so this one is shortened to
 * fit the 48 x 48 frame, and cut short wherever it would poke out of the frame.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, joints, material, POSES, unit } from '../frame.mjs'

export const id = 'lance-and-shield'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const GOLD = material('#e2b848')
const WOOD = material('#9a6034')
const WRAP = material('#3a5aa8')
const STEEL = material('#c4cad8')
const IRON = material('#4a505e')
const SHIELD_FACE = material('#2e4f9e')
const TEAL = '#5eead4'
const SHINE = '#ffffff'

/** How long the whole lance is, butt to point, in pixels (before the frame cuts it short). */
const LANCE_LENGTH = 30

/**
 * How the lance is held in a frame: `dir` is the way it points, and `back` is
 * how many of its pixels are behind the hand (the rest are in front of it).
 */
const COUCHED = { dir: [1, -0.25], back: 11 }
const UPRIGHT = { dir: [0.6, -1], back: 9 }

/**
 * The four holds of the attack. In the first two the hand is up behind the
 * head, so the lance is cocked overhead (its butt sticks out behind the head,
 * its point out in front); then it's thrust straight out, then pulled back.
 */
const ATTACK_HOLDS = [
  { dir: [1, -0.75], back: 12 },
  { dir: [1, -0.35], back: 12 },
  { dir: [1, 0.06], back: 13 },
  { dir: [1, -0.15], back: 12 },
]

export function draw(canvas, pose, row) {
  drawShield(canvas, pose.back)
  drawLance(canvas, pose.front, holdFor(pose, row))
  // In the raised frames the hand is behind the head, so the lance near it is too.
  if (pose.raised) eraseOverHead(canvas, pose)
}

/** How the lance is held in this pose of this row. */
function holdFor(pose, row) {
  if (row === 'swing') return ATTACK_HOLDS[POSES.swing.indexOf(pose)]
  if (row === 'cast') return UPRIGHT
  return COUCHED
}

// ---------------------------------------------------------------------------
// The lance (front hand)
// ---------------------------------------------------------------------------

/** The whole lance along its hold: butt and grip, the hand guard, the shaft, then the point and pennant. */
function drawLance(canvas, hand, hold) {
  const at = ruler(hand, hold.dir)
  const butt = -reachInFrame(at, -1, hold.back)
  const tip = reachInFrame(at, 1, LANCE_LENGTH - hold.back)
  drawShaft(canvas, at, butt, tip)
  drawHandGuard(canvas, at)
  drawPoint(canvas, at, tip)
  drawPennant(canvas, at, tip)
}

/** The wooden shaft from butt to point, with a gold cap on the butt and a blue grip around the hand. */
function drawShaft(canvas, at, butt, tip) {
  canvas.line(at(butt), at(tip - 4), 2.2, WOOD)
  canvas.line(at(-3), at(1), 2.6, WRAP)
  canvas.line(at(butt), at(butt + 1), 2.6, GOLD, { edge: false })
}

/** The vamplate: a small steel cone just in front of the hand, wide end toward the hand, with a gold rim. */
function drawHandGuard(canvas, at) {
  canvas.polygon([at(1.5, 3), at(5, 1.2), at(5, -1.2), at(1.5, -3)], STEEL)
  canvas.line(at(1.5, 3), at(1.5, -3), 1.2, GOLD, { edge: false })
}

/** An iron band, then the steel point coming to a sharp tip, with a shine along it. */
function drawPoint(canvas, at, tip) {
  canvas.line(at(tip - 5), at(tip - 4), 2.8, IRON, { edge: false })
  canvas.polygon([at(tip - 4, 1.6), at(tip, 0), at(tip - 4, -1.6)], STEEL)
  canvas.dots([at(tip - 2, 0.5).map(Math.round)], SHINE)
}

/** A small teal swallow-tailed flag tied on just behind the point, trailing back along the shaft. */
function drawPennant(canvas, at, tip) {
  const knot = tip - 6
  canvas.polygon([at(knot, -1), at(knot - 4, -1), at(knot - 4, -3.5), at(knot - 2.5, -2.5), at(knot - 1, -4)], material(TEAL), { edge: false })
}

/**
 * Wipes the lance off the head, for frames where the hand is raised behind
 * it: the body draws that arm before the head, and the lance should look
 * like it's behind the head too. (The head's size matches scripts/sprites/body.mjs.)
 */
function eraseOverHead(canvas, pose) {
  const [hx, hy] = joints(pose).head
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      const inside = ((x - hx) / 9) ** 2 + ((y - hy) / 8.5) ** 2 <= 1
      if (inside) canvas.pixels[y][x] = null
    }
  }
}

// ---------------------------------------------------------------------------
// The shield (back arm), the same kite shield the old sword and shield had
// ---------------------------------------------------------------------------

/** How high the shield's middle may go (a smaller y is higher up the frame). */
const LOWEST_SHIELD_MIDDLE = 29

/**
 * The kite shield, strapped to the back arm with its middle a little in front
 * of the back hand: flat on top, pointed at the bottom.
 */
function drawShield(canvas, backHand) {
  const cx = backHand[0] + 1
  // When the back hand comes up (casting), the shield hangs from it no higher
  // than this, so it never covers the face.
  const cy = Math.max(backHand[1] - 1, LOWEST_SHIELD_MIDDLE)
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

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from `origin` along `direction`. at(t, side) is the point `t`
 * pixels along it and `side` pixels to its left (for a ruler pointing right,
 * that's up). Drawing along a ruler means the same parts work at any angle.
 */
function ruler(origin, direction) {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * t + uy * side, origin[1] + uy * t - ux * side]
}

/**
 * How far the lance can reach from the hand, up to `wanted` pixels, going
 * forward (`way` 1) or backward (`way` -1) along the ruler, while staying a
 * pixel inside the frame. A long lance would otherwise poke out and be cut off.
 */
function reachInFrame(at, way, wanted) {
  const inside = ([x, y]) => x >= 1 && y >= 1 && x <= FRAME - 2 && y <= FRAME - 2
  let t = wanted
  while (t > 4 && !inside(at(way * t))) t -= 0.5
  return t
}
