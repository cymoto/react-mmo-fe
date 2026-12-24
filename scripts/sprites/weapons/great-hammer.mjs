/**
 * A great hammer: a huge two-handed war hammer, bigger than the great axe. A
 * long dark haft with a leather grip, and a massive square steel head across
 * its top with a flat striking face at each end and a gold band round the
 * middle. Like the great axe, when it swings the haft runs through both hands
 * (back hand low, front hand higher up) and the head sits past the front hand;
 * everywhere else it's carried low in the front hand, head down, the way the
 * pose aims, as if it's too heavy to lift. Colours match its still picture,
 * public/art/gear/great-hammer.svg.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, material, unit } from '../frame.mjs'

export const id = 'great-hammer'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const WOOD = material('#6a4024')
const LEATHER = material('#7a4a2c')
const STEEL = material('#c4cad8')
const DARK_STEEL = material('#6a7286')
const GOLD = material('#e2b848')
const SHINE = '#ffffff'

/** How far past the front hand the middle of the hammer head is (the great axe's is 9). */
const HEAD_PAST_HAND = 12
/** How far the haft sticks out behind the hand that holds it lowest. */
const BUTT_LENGTH = 3
/** Half the head's size along the haft, and half its size across it (the axe's blades reach 7.8 across). */
const HEAD_HALF_ALONG = 3.5
const HEAD_HALF_ACROSS = 9

export function draw(canvas, pose, row) {
  const { butt, hand, dir } = row === attackRow ? twoHandedGrip(pose) : carriedGrip(pose)
  const head = along(hand, dir, reachInFrame(hand, dir, HEAD_PAST_HAND, 6))
  drawHaft(canvas, butt, hand, along(head, dir, 1), dir)
  drawHead(canvas, head, dir)
}

/** A point `t` pixels from `start` along the hammer, and `side` pixels across it. */
function along(start, [dx, dy], t, side = 0) {
  return [start[0] + dx * t - dy * side, start[1] + dy * t + dx * side]
}

/** Swinging: the haft lies along the line from the back hand to the front hand. */
function twoHandedGrip(pose) {
  const dir = unit([pose.front[0] - pose.back[0], pose.front[1] - pose.back[1]])
  return { butt: along(pose.back, dir, -BUTT_LENGTH), hand: pose.front, dir }
}

/** Carrying: one hand on the haft, which points the way the pose aims (down and forward). */
function carriedGrip(pose) {
  const dir = unit(pose.aim)
  return { butt: along(pose.front, dir, -8), hand: pose.front, dir }
}

/** The thick haft from the butt to the head, with a leather grip round the hand. */
function drawHaft(canvas, butt, hand, top, dir) {
  canvas.line(butt, top, 3, WOOD)
  canvas.line(along(hand, dir, -3), along(hand, dir, 2), 3.4, LEATHER, { edge: false })
}

/**
 * The head: a big steel block across the haft, a darker flat striking face at
 * each end (a little wider than the block), a gold band in the middle and a shine.
 */
function drawHead(canvas, head, dir) {
  const corner = (t, side) => along(head, dir, t, side)
  const a = HEAD_HALF_ALONG
  const w = HEAD_HALF_ACROSS
  canvas.polygon([corner(-a, w), corner(a, w), corner(a, -w), corner(-a, -w)], STEEL)
  for (const side of [1, -1]) {
    canvas.polygon([corner(-a - 1, side * (w - 2)), corner(a + 1, side * (w - 2)), corner(a + 1, side * (w + 0.5)), corner(-a - 1, side * (w + 0.5))], DARK_STEEL)
  }
  canvas.polygon([corner(-a, 1.2), corner(a, 1.2), corner(a, -1.2), corner(-a, -1.2)], GOLD, { edge: false })
  canvas.dots([corner(a - 1, 4).map(Math.round), corner(a - 1, 5).map(Math.round)], SHINE)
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
