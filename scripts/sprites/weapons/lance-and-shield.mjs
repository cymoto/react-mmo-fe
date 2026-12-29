/**
 * A lance and shield: a long, thick wooden lance with a big steel point in
 * the front hand, and a big blue heater shield (flat on top, curving down to
 * a point) with a gold rim and a teal cross on the back arm. Both are drawn
 * chunky on purpose, so the guard reads as the heavy one at a glance. The shield is drawn first so the lance passes over it, and it stays
 * held up in front of the body in every pose, so it's always visible.
 * Colours match its still picture, public/art/gear/lance-and-shield.svg.
 *
 * Tiers: the lance's point (its edge and tip), and the shield's metal rim, take
 * the tier's colour. On gem tiers the shield's emblem holds a gem where the
 * cross meets, and a small gem is set into the hand guard.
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
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row, options)`,
 * where `options.tier` is the gear tier to draw (see scripts/sprites/tierParts.mjs).
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, joints, material, POSES, unit } from '../frame.mjs'
import { edgeMaterial, gemColor, setGems, tierOf } from '../tierParts.mjs'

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
const LANCE_LENGTH = 48

/** How thick the wooden shaft is, in pixels (the dark outline adds one more on each side). */
const SHAFT_WIDTH = 4

/**
 * How the lance is held in a frame: `dir` is the way it points (as [right, down]),
 * and `back` is how many of its pixels are behind the hand (the rest are in front of it).
 */
const UPRIGHT = { dir: [0.36, -1], back: 15 }
const RAISED_HIGH = { dir: [0.45, -1], back: 12 }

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
  { dir: [1.3, -1], back: 22 },
  { dir: [1, 0.12], back: 26 },
  { dir: [1, 0.02], back: 30 },
  { dir: [0.36, -1], back: 15 },
]

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  drawShield(canvas, pose.back, tier)
  drawLance(canvas, pose.front, holdFor(pose, row), tier)
  // In the raised frames the hand is behind the head, so the lance near it is too.
  if (pose.raised) eraseOverHead(canvas, pose)
}

/** How the lance is held in this pose of this row. */
const holdFor = (pose, row) => {
  if (row === 'swing') return ATTACK_HOLDS[POSES.swing.indexOf(pose)]
  if (row === 'cast') return RAISED_HIGH
  return UPRIGHT
}

// ---------------------------------------------------------------------------
// The lance (front hand)
// ---------------------------------------------------------------------------

/** The whole lance along its hold: shaft, butt cap and grip, the hand guard, then the pennant and the point. */
const drawLance = (canvas, hand, hold, tier) => {
  const at = ruler(hand, hold.dir)
  const butt = -reachInFrame(at, -1, hold.back)
  const tip = reachInFrame(at, 1, LANCE_LENGTH - hold.back)
  drawShaft(canvas, at, butt, tip)
  drawGrip(canvas, at, butt)
  drawHandGuard(canvas, at, tier)
  drawPennant(canvas, at, tip)
  drawPoint(canvas, at, tip, tier)
}

/** The wooden shaft from butt to point, with a lighter streak along its lit side so it reads as round. */
const drawShaft = (canvas, at, butt, tip) => {
  canvas.line(at(butt), at(tip - 8), SHAFT_WIDTH, WOOD)
  pen(canvas, at(butt + 2, 1), at(tip - 10, 1), WOOD.light)
}

/**
 * A gold cap on the butt, and a long, solid blue leather grip around the
 * hand, a little fatter than the shaft, with two dark bindings across it.
 */
const drawGrip = (canvas, at, butt) => {
  canvas.line(at(butt), at(butt + 2), SHAFT_WIDTH + 1.2, GOLD, { edge: false })
  canvas.line(at(-5), at(1.5), SHAFT_WIDTH + 1.2, WRAP)
  for (const t of [-3.5, -0.5]) pen(canvas, at(t, 2), at(t, -2), WRAP.edge)
}

/**
 * The vamplate: a steel cone just in front of the hand that guards it, wide
 * end toward the hand with a gold rim, and a shine on its lit side.
 */
const drawHandGuard = (canvas, at, tier) => {
  canvas.polygon([at(1.5, 5.5), at(9, 2.2), at(9, -2.2), at(1.5, -5.5)], STEEL)
  canvas.line(at(1.5, 5.5), at(1.5, -5.5), 1.6, GOLD, { edge: false })
  pen(canvas, at(3, 3.6), at(7.5, 1.8), SHINE)
  pen(canvas, at(3, -3.6), at(7.5, -1.8), STEEL.shade)
  setGems(canvas, [at(5, 0)], tier)
}

/**
 * An iron collar where the point fits on, then the long steel point: a
 * leaf shape that swells and comes to a sharp tip, with a dark ridge down
 * its middle and a bright shine along its lit edge. Its other edge and its
 * tip are in the tier's colour.
 */
const drawPoint = (canvas, at, tip, tier) => {
  const edge = edgeMaterial(tier)
  canvas.line(at(tip - 10), at(tip - 8), SHAFT_WIDTH + 1.2, IRON, { edge: false })
  canvas.polygon([at(tip - 8, 2.2), at(tip - 5, 3.2), at(tip, 0), at(tip - 5, -3.2), at(tip - 8, -2.2)], STEEL)
  canvas.polygon([at(tip - 7.5, -1), at(tip - 5, -2.4), at(tip, 0), at(tip - 3, -0.2)], edge, { edge: false })
  canvas.polygon([at(tip - 3, 1.3), at(tip, 0), at(tip - 3, -1.3)], edge, { edge: false })
  pen(canvas, at(tip - 7.5, -0.2), at(tip - 3.5, -0.2), STEEL.shade)
  pen(canvas, at(tip - 7, 1.6), at(tip - 3, 0.8), SHINE)
}

/** A teal swallow-tailed flag tied on behind the point, trailing back along the shaft. */
const drawPennant = (canvas, at, tip) => {
  const knot = tip - 11
  canvas.polygon([at(knot, -1.8), at(knot - 7, -1.8), at(knot - 8, -6), at(knot - 4.5, -4.2), at(knot - 1.5, -6.5)], material(TEAL), { edge: false })
}

/** A one-pixel line in a single colour (a shine or a ridge), from one point to another. */
const pen = (canvas, [x0, y0], [x1, y1], color) => {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1
  for (let i = 0; i <= steps; i++) canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps - 0.5), Math.round(y0 + ((y1 - y0) * i) / steps - 0.5), color)
}

/**
 * Wipes the lance off the head, for frames where the hand is raised behind
 * it: the body draws that arm before the head, and the lance should look
 * like it's behind the head too. (The head's size matches scripts/sprites/body.mjs.)
 */
const eraseOverHead = (canvas, pose) => {
  const [hx, hy] = joints(pose).head
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      const inside = ((x - hx) / 9) ** 2 + ((y - hy) / 8.5) ** 2 <= 1
      if (inside) canvas.pixels[y][x] = null
    }
  }
}

// ---------------------------------------------------------------------------
// The shield (back arm): a big heater shield
// ---------------------------------------------------------------------------

/** How high the shield's middle may go (a smaller y is higher up the frame). */
const LOWEST_SHIELD_MIDDLE = 31

/**
 * The shield's size, in pixels from its middle: half its width, how far its
 * flat top is above the middle, and how far its point is below it. The face
 * is the same shape, RIM pixels smaller all round (the gold rim shows around it).
 */
const SHIELD = { halfWidth: 7.5, top: 9, bottom: 12 }
const RIM = 1.5

/**
 * The heater shield, strapped to the back arm with its middle a little in
 * front of the back hand: flat on top, straight sides, then curving in to a
 * point at the bottom. A metal rim in the tier's colour, blue face, a shine down
 * its lit (left) side, then the emblem.
 */
const drawShield = (canvas, backHand, tier) => {
  const cx = backHand[0] + 1
  // When the back hand comes up (casting), the shield hangs from it no higher
  // than this, so it never covers the face.
  const cy = Math.max(backHand[1] - 1, LOWEST_SHIELD_MIDDLE)
  const { halfWidth, top, bottom } = SHIELD
  canvas.polygon(heater(cx, cy, halfWidth, top, bottom), edgeMaterial(tier))
  canvas.polygon(heater(cx, cy, halfWidth - RIM, top - RIM, bottom - RIM * 1.6), SHIELD_FACE)
  pen(canvas, [cx - halfWidth + 2.5, cy - top + 2.5], [cx - halfWidth + 2.5, cy + 2], SHIELD_FACE.light)
  drawEmblem(canvas, Math.round(cx), Math.round(cy), gemColor(tier) ?? SHINE)
}

/**
 * The corners of a heater shape centred on (cx, cy): a flat top `top` above
 * the middle, straight sides down to just below the middle, then two curved
 * edges (a few short straight steps each) that meet at the point, `bottom`
 * below the middle.
 */
const heater = (cx, cy, halfWidth, top, bottom) => {
  const sideEnd = cy + 1
  const curve = [0.35, 0.7, 0.9].map((k) => [halfWidth * (1 - k * k), sideEnd + (cy + bottom - sideEnd) * k])
  return [
    [cx - halfWidth, cy - top],
    [cx + halfWidth, cy - top],
    [cx + halfWidth, sideEnd],
    ...curve.map(([dx, y]) => [cx + dx, y]),
    [cx, cy + bottom],
    ...curve.reverse().map(([dx, y]) => [cx - dx, y]),
    [cx - halfWidth, sideEnd],
  ]
}

/** The teal cross on the shield's face, two pixels thick, with a gem where its lines meet (white, or the tier's gem on gem tiers). */
const drawEmblem = (canvas, x, y, gem) => {
  const cross = []
  for (let i = -6; i <= 7; i++) cross.push([x, y + i], [x + 1, y + i])
  for (let i = -4; i <= 5; i++) cross.push([x + i, y - 2], [x + i, y - 1])
  canvas.dots(cross, TEAL)
  canvas.dots([[x, y - 2], [x + 1, y - 2], [x, y - 1], [x + 1, y - 1]], gem)
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from `origin` along `direction`. at(t, side) is the point `t`
 * pixels along it and `side` pixels to its left (for a ruler pointing right,
 * that's up). Drawing along a ruler means the same parts work at any angle.
 */
const ruler = (origin, direction) => {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * t + uy * side, origin[1] + uy * t - ux * side]
}

/**
 * How far the lance can reach from the hand, up to `wanted` pixels, going
 * forward (`way` 1) or backward (`way` -1) along the ruler, while staying a
 * pixel inside the frame. A long lance would otherwise poke out and be cut off.
 */
const reachInFrame = (at, way, wanted) => {
  const inside = ([x, y]) => x >= 1 && y >= 1 && x <= FRAME - 2 && y <= FRAME - 2
  let t = wanted
  while (t > 4 && !inside(at(way * t))) t -= 0.5
  return t
}
