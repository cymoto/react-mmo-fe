/**
 * A wooden club, drawn in the front hand in every hero pose: a leather-wrapped
 * handle that widens into a heavy knotted head with iron studs, pointing the
 * way the pose aims. Colours match its still picture, public/art/gear/wooden-club.svg.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * Clubs only come in Copper (COPPER_ONLY_WORD in src/config/gearTiers.ts), so this one sets
 * `tiered = false` and gets no tier sheets.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, material, unit } from '../frame.mjs'

export const id = 'wooden-club'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

/** False: clubs only come in Copper, so the sheet script draws no tier sheets for this one. */
export const tiered = false

const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const LEATHER = material('#7a4a2c')
const IRON = '#4a505e'

/** How far the end of the club's head is from the hand. */
const LENGTH = 14

export const draw = (canvas, pose) => {
  const hand = pose.front
  const dir = unit(pose.aim)
  drawHead(canvas, hand, dir, reachInFrame(hand, dir, LENGTH, 1))
  drawHandle(canvas, hand, dir)
  drawKnotsAndStuds(canvas, hand, dir)
}

/** A point `t` pixels from the hand along the club, and `side` pixels across it. */
const along = (hand, [dx, dy], t, side = 0) => {
  return [hand[0] + dx * t - dy * side, hand[1] + dy * t + dx * side]
}

/** The wood, `length` pixels past the hand: thin at the hand, swelling out to a rounded, heavy end. */
const drawHead = (canvas, hand, dir, length) => {
  canvas.polygon(
    [along(hand, dir, 2, 1.4), along(hand, dir, 8, 2.4), along(hand, dir, length - 1, 3), along(hand, dir, length, 0), along(hand, dir, length - 1, -3), along(hand, dir, 8, -2.4), along(hand, dir, 2, -1.4)],
    WOOD,
  )
}

/** The leather-wrapped handle the hand holds, with a dark wooden knob at the bottom. */
const drawHandle = (canvas, hand, dir) => {
  canvas.line(along(hand, dir, -3), along(hand, dir, 3), 2.5, LEATHER)
  canvas.ellipse(...along(hand, dir, -3.5), 1.5, 1.5, DARK_WOOD, { edge: false })
}

/** A dark knot in the wood and two iron studs near the end, one pixel each. */
const drawKnotsAndStuds = (canvas, hand, dir) => {
  // (These sit a little back from the end, so they stay on the head even when it's shortened.)
  const pixel = (t, side) => along(hand, dir, t, side).map(Math.round)
  canvas.dots([pixel(8, -1)], DARK_WOOD.base)
  canvas.dots([pixel(11, 1.5), pixel(12, -1.5)], IRON)
}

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
