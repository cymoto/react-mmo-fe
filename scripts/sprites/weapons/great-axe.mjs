/**
 * A great axe: a long wooden haft with gold bands and a big double-bladed
 * steel head with a red gem. It's two-handed, so when it swings the haft runs
 * through both hands (back hand low on the haft, front hand higher up) and the
 * head sits past the front hand. Everywhere else it's carried low in the
 * front hand, head down, the way the pose aims. Colours match its still
 * picture, public/art/gear/great-axe.svg.
 *
 * Tiers: both blades' curved cutting edges take the tier's colour, and on gem
 * tiers a small gem is set into each blade by the haft.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row, options)`,
 * where `options.tier` is the gear tier to draw (see scripts/sprites/tierParts.mjs).
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, material, unit } from '../frame.mjs'
import { edgeLine, edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'great-axe'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const WOOD = material('#9a6034')
const GOLD = material('#e2b848')
const STEEL = material('#c4cad8')
const SOCKET = material('#6a7286')
const GEM = '#f87171'
const SHINE = '#ffffff'

/** How far past the front hand the middle of the axe head is. */
const HEAD_PAST_HAND = 9
/** How far the haft sticks out behind the hand that holds it lowest. */
const BUTT_LENGTH = 3

export const draw = (canvas, pose, row, options) => {
  const { butt, hand, dir } = row === attackRow ? twoHandedGrip(pose) : carriedGrip(pose)
  const head = along(hand, dir, reachInFrame(hand, dir, HEAD_PAST_HAND, 6))
  drawHaft(canvas, butt, along(head, dir, 1.5), dir)
  drawHead(canvas, head, dir, tierOf(options))
}

/** A point `t` pixels from `start` along the axe, and `side` pixels across it. */
const along = (start, [dx, dy], t, side = 0) => {
  return [start[0] + dx * t - dy * side, start[1] + dy * t + dx * side]
}

/** Swinging: the haft lies along the line from the back hand to the front hand. */
const twoHandedGrip = (pose) => {
  const dir = unit([pose.front[0] - pose.back[0], pose.front[1] - pose.back[1]])
  return { butt: along(pose.back, dir, -BUTT_LENGTH), hand: pose.front, dir }
}

/** Carrying: one hand on the haft, which points the way the pose aims (down and forward). */
const carriedGrip = (pose) => {
  const dir = unit(pose.aim)
  return { butt: along(pose.front, dir, -7), hand: pose.front, dir }
}

/** The wooden haft from the butt to the head, with two gold bands. */
const drawHaft = (canvas, butt, top, dir) => {
  canvas.line(butt, top, 2.5, WOOD)
  for (const t of [1, 4]) canvas.line(along(butt, dir, t), along(butt, dir, t + 1), 3.2, GOLD, { edge: false })
}

/**
 * The head: a crescent-shaped steel blade on each side of the haft, narrow
 * where it meets the haft and fanning out to a long curved cutting edge, then
 * a dark steel socket holding them, with the red gem in the middle.
 */
const drawHead = (canvas, head, dir, tier) => {
  for (const side of [1, -1]) {
    const blade = BLADE_SHAPE.map(([t, out]) => along(head, dir, t, side * out))
    canvas.polygon(blade, STEEL)
    drawCuttingEdge(canvas, head, dir, side, tier)
    // A white shine just inside the cutting edge.
    canvas.dots([along(head, dir, -1, side * 5.8).map(Math.round), along(head, dir, 1, side * 5.8).map(Math.round)], SHINE)
    setGems(canvas, [along(head, dir, 0, side * 3.4)], tier)
  }
  canvas.polygon([along(head, dir, -2.2, 1.7), along(head, dir, 2.2, 1.7), along(head, dir, 2.2, -1.7), along(head, dir, -2.2, -1.7)], SOCKET)
  canvas.dots([head.map(Math.round)], GEM)
}

/** The curved cutting edge just inside one blade's outer rim, in the tier's colour. */
const drawCuttingEdge = (canvas, head, dir, side, tier) => {
  const edge = edgeMaterial(tier).base
  const rim = CUTTING_EDGE.map(([t, out]) => along(head, dir, t, side * out))
  for (let i = 1; i < rim.length; i++) edgeLine(canvas, rim[i - 1], rim[i], edge)
}

/** The cutting edge's points, a pixel inside the blade's curved rim (the outline's own dark pixels stay). */
const CUTTING_EDGE = [[-3.8, 5.4], [-2.2, 6.6], [0, 7], [2.2, 6.6], [3.8, 5.4]]

/** One blade's outline as [along the haft, out from the haft] pairs: neck, then the curved edge. */
const BLADE_SHAPE = [[-1.5, 1.5], [-4.4, 6.2], [-2.4, 7.4], [0, 7.8], [2.4, 7.4], [4.4, 6.2], [1.5, 1.5]]

/**
 * How far along `dir` from `start` the weapon can reach, up to `wanted`,
 * while staying `margin` pixels inside the frame. In the raised swing frames
 * the hand is near the top, so a full-length weapon would poke out of the
 * frame and be cut off; this shortens it just enough for those frames.
 */
const reachInFrame = (start, dir, wanted, margin) => {
  const inside = ([x, y]) => x >= margin && y >= margin && x <= FRAME - 1 - margin && y <= FRAME - 1 - margin
  let t = wanted
  while (t > 4 && !inside(along(start, dir, t))) t -= 0.5
  return t
}
