/**
 * A parrying knife, held in the back hand (it used to be a secondary weapon). It's small, with
 * a leather grip, a gold pommel, a wide steel guard whose tips hook forward to
 * catch a blade, and a short blade. When the hero swings, the knife is
 * held up, point forward, ready to parry; the rest of the time it points down.
 * Colours match its still picture, public/art/gear/parrying-knife.svg.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { material, unit } from '../frame.mjs'

export const id = 'parrying-knife'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const GOLD = material('#e2b848')
const LEATHER = material('#7a4a2c')
const STEEL = material('#c4cad8')
const SHINE = '#ffffff'

/** Where the knife points from the back hand: up and forward to guard, or down at rest. */
const GUARD_UP = [0.6, -0.8]
const POINT_DOWN = [0.45, 0.9]

const BLADE_LENGTH = 7

export function draw(canvas, pose, row) {
  const hand = pose.back
  const dir = unit(row === attackRow ? GUARD_UP : POINT_DOWN)
  drawGrip(canvas, hand, dir)
  drawBlade(canvas, hand, dir)
  drawGuard(canvas, hand, dir)
}

/** A point `t` pixels from the hand along the knife, and `side` pixels across it. */
function along(hand, [dx, dy], t, side = 0) {
  return [hand[0] + dx * t - dy * side, hand[1] + dy * t + dx * side]
}

/** The leather grip in the hand, with a gold pommel at its end. */
function drawGrip(canvas, hand, dir) {
  canvas.line(along(hand, dir, -2.5), along(hand, dir, 1.5), 2.2, LEATHER)
  canvas.dots([along(hand, dir, -3).map(Math.round)], GOLD.base)
}

/** A short, narrow blade with a white shine near its base, so it stands out against a grey shirt. */
function drawBlade(canvas, hand, dir) {
  const base = 2
  const tip = base + BLADE_LENGTH
  canvas.polygon([along(hand, dir, base, 1.2), along(hand, dir, tip - 2, 1.1), along(hand, dir, tip, 0), along(hand, dir, tip - 2, -1.1), along(hand, dir, base, -1.2)], STEEL)
  canvas.dots([along(hand, dir, base + 2).map(Math.round)], SHINE)
}

/** The wide guard across the blade; each tip bends forward one pixel, like a hook. */
function drawGuard(canvas, hand, dir) {
  const pixel = (t, side) => along(hand, dir, t, side).map(Math.round)
  const guard = [-2, -1, 0, 1, 2].map((side) => pixel(1.5, side))
  const hooks = [pixel(2.5, 2.6), pixel(2.5, -2.6)]
  canvas.dots([...guard, ...hooks], STEEL.shade)
}
