/**
 * A lance and shield: a long wooden lance with a big steel point in the front
 * hand, and a blue kite shield with a gold rim and a teal cross on the back
 * arm. The shield is drawn first so the lance passes over it, and it stays
 * held up in front of the body in every pose, so it's always visible.
 * Colours match its still picture, public/art/gear/lance-and-shield.svg.
 *
 * How the lance is held:
 * - Walking about (idle, walk): upright, like a guard on watch, its butt down
 *   by the feet and its point up above the head.
 * - Attacking (the swing row): it doesn't chop like a sword. Four beats:
 *   1. held up (the hand is up behind the head),
 *   2. lowered until it's level, pointing at the enemy,
 *   3. stabbed straight forward (the body leans in with it),
 *   4. pulled back and raised up again, ready to go back to standing upright.
 * - Casting: held up high and leaning forward, like a standard.
 *
 * A real lance is far longer than a hero is tall, so this one is shortened to
 * fit the 48 x 48 frame, and cut short wherever it would poke out of the frame
 * (the point is always drawn at the end, so it never looks snapped off).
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
const LANCE_LENGTH = 40

/** How thick the wooden shaft is, in pixels (the dark outline adds one more on each side). */
const SHAFT_WIDTH = 3

/**
 * How the lance is held in a frame: `dir` is the way it points (as [right, down]),
 * and `back` is how many of its pixels are behind the hand (the rest are in front of it).
 */
const UPRIGHT = { dir: [0.45, -1], back: 13 }
const RAISED_HIGH = { dir: [0.5, -1], back: 10 }

/**
 * The four beats of the attack, one per frame of the swing row (see the list
 * at the top). Frame 1's hand is up behind the head, so the lance is held up
 * and cocked back: its point sticks up past the head and its butt out
 * behind the shoulder. Frame 2's hand is still up there, but the lance has
 * come down level, aimed at the enemy. Frame 3 drives it straight out at
 * chest height as the body lunges in. Frame 4 tips it back up, close to
 * how it's held standing (UPRIGHT), so going back to idle looks smooth.
 */
const ATTACK_HOLDS = [
  { dir: [1.3, -1], back: 20 },
  { dir: [1, 0.12], back: 22 },
  { dir: [1, 0.02], back: 20 },
  { dir: [0.4, -1], back: 13 },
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
  if (row === 'cast') return RAISED_HIGH
  return UPRIGHT
}

// ---------------------------------------------------------------------------
// The lance (front hand)
// ---------------------------------------------------------------------------

/** The whole lance along its hold: shaft, butt cap and grip, the hand guard, then the pennant and the point. */
function drawLance(canvas, hand, hold) {
  const at = ruler(hand, hold.dir)
  const butt = -reachInFrame(at, -1, hold.back)
  const tip = reachInFrame(at, 1, LANCE_LENGTH - hold.back)
  drawShaft(canvas, at, butt, tip)
  drawGrip(canvas, at, butt)
  drawHandGuard(canvas, at)
  drawPennant(canvas, at, tip)
  drawPoint(canvas, at, tip)
}

/** The wooden shaft from butt to point, with a lighter streak along its lit side so it reads as round. */
function drawShaft(canvas, at, butt, tip) {
  canvas.line(at(butt), at(tip - 6), SHAFT_WIDTH, WOOD)
  pen(canvas, at(butt + 2, 0.6), at(tip - 8, 0.6), WOOD.light)
}

/** A gold cap on the butt, and the blue leather grip around the hand with a dark binding across it. */
function drawGrip(canvas, at, butt) {
  canvas.line(at(butt), at(butt + 1.5), SHAFT_WIDTH + 0.8, GOLD, { edge: false })
  canvas.line(at(-3), at(1.5), SHAFT_WIDTH + 0.8, WRAP)
  pen(canvas, at(-1, 1.4), at(-1, -1.4), WRAP.edge)
}

/**
 * The vamplate: a steel cone just in front of the hand that guards it, wide
 * end toward the hand with a gold rim, and a shine on its lit side.
 */
function drawHandGuard(canvas, at) {
  canvas.polygon([at(1.5, 4), at(6.5, 1.6), at(6.5, -1.6), at(1.5, -4)], STEEL)
  canvas.line(at(1.5, 4), at(1.5, -4), 1.4, GOLD, { edge: false })
  pen(canvas, at(3, 2.2), at(5, 1.2), SHINE)
}

/**
 * An iron collar where the point fits on, then the long steel point: a
 * leaf shape that swells and comes to a sharp tip, with a dark ridge down
 * its middle and a bright shine along its lit edge.
 */
function drawPoint(canvas, at, tip) {
  canvas.line(at(tip - 8), at(tip - 6.5), SHAFT_WIDTH + 0.8, IRON, { edge: false })
  canvas.polygon([at(tip - 6.5, 1.8), at(tip - 4, 2.6), at(tip, 0), at(tip - 4, -2.6), at(tip - 6.5, -1.8)], STEEL)
  pen(canvas, at(tip - 6, -0.2), at(tip - 1.5, -0.2), STEEL.shade)
  pen(canvas, at(tip - 5.5, 1.2), at(tip - 1.5, 0.4), SHINE)
}

/** A teal swallow-tailed flag tied on behind the point, trailing back along the shaft. */
function drawPennant(canvas, at, tip) {
  const knot = tip - 9
  canvas.polygon([at(knot, -1.4), at(knot - 6, -1.4), at(knot - 7, -5), at(knot - 4, -3.5), at(knot - 1.5, -5.5)], material(TEAL), { edge: false })
}

/** A one-pixel line in a single colour (a shine or a ridge), from one point to another. */
function pen(canvas, [x0, y0], [x1, y1], color) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1
  for (let i = 0; i <= steps; i++) canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps - 0.5), Math.round(y0 + ((y1 - y0) * i) / steps - 0.5), color)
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
