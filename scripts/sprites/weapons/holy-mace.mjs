/**
 * A holy mace, drawn in the front hand in every hero pose: a blue-wrapped
 * handle, a dark steel shaft and a flanged gold head with a blue gem, glowing
 * with a pale halo. It points the way the pose aims. Colours match its still
 * picture, public/art/gear/holy-mace.svg.
 *
 * Tiers: the tips of the four flanges take the tier's colour, and on gem tiers
 * two small gems are set into the steel shaft.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row, options)`,
 * where `options.tier` is the gear tier to draw (see scripts/sprites/tierParts.mjs).
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, material, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'holy-mace'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const WRAP = material('#3a5aa8')
const SHAFT = material('#6a7286')
const GOLD = material('#e2b848')
const HALO = material('#fff6c8')
const GEM = '#4a78c8'

/** How far the middle of the mace's head is from the hand. */
const HEAD_AT = 11

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  const hand = pose.front
  const dir = unit(pose.aim)
  const headAt = reachInFrame(hand, dir, HEAD_AT, 6)
  const head = along(hand, dir, headAt)
  drawHalo(canvas, head)
  drawHandle(canvas, hand, dir, headAt)
  setGems(canvas, [along(hand, dir, 3.5), along(hand, dir, headAt - 3.5)], tier)
  drawHead(canvas, head, dir, tier)
}

/** A point `t` pixels from the hand along the mace, and `side` pixels across it. */
const along = (hand, [dx, dy], t, side = 0) => {
  return [hand[0] + dx * t - dy * side, hand[1] + dy * t + dx * side]
}

/** The soft holy glow behind the head (flat, no shading, so it reads as light). */
const drawHalo = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 5, 5, HALO, { edge: false, flat: true })
}

/** The wrapped grip behind the hand, a small gold pommel, then the steel shaft up to the head. */
const drawHandle = (canvas, hand, dir, headAt) => {
  canvas.line(along(hand, dir, -3), along(hand, dir, 2), 2.5, WRAP)
  canvas.ellipse(...along(hand, dir, -3.5), 1.3, 1.3, GOLD, { edge: false })
  canvas.line(along(hand, dir, 2), along(hand, dir, headAt - 2), 2, SHAFT)
}

/** The gold head: four short flanges sticking out, their tips in the tier's colour, a round middle and a blue gem. */
const drawHead = (canvas, head, dir, tier) => {
  for (const [t, side] of FLANGES) {
    canvas.line(head, along(head, dir, t, side), 2, GOLD)
    canvas.line(along(head, dir, t * 0.7, side * 0.7), along(head, dir, t, side), 2, edgeMaterial(tier), { edge: false })
  }
  canvas.ellipse(head[0], head[1], 2.5, 2.5, GOLD)
  canvas.dots([head.map(Math.round)], GEM)
}

/** Where each flange's tip is from the middle of the head, as [along the shaft, across it]. */
const FLANGES = [[0, 4.8], [0, -4.8], [4.8, 0], [-3, 0]]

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
