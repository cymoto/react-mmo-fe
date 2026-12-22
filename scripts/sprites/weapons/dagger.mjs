/**
 * A dagger, drawn in the front hand in every hero pose: a purple gem pommel,
 * a red-wrapped grip, a small gold guard and a short steel blade pointing the
 * way the pose aims. It's shorter than the short sword (its blade is 7 pixels
 * long, the sword's 14). Colours match its still picture, public/art/gear/dagger.svg.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { material, unit } from '../frame.mjs'

export const id = 'dagger'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const GEM = '#c084fc'
const WRAP = material('#a83a48')
const GOLD = material('#e2b848')
const STEEL = material('#c4cad8')
const SHINE = '#ffffff'

const BLADE_LENGTH = 7

export function draw(canvas, pose) {
  const hand = pose.front
  const dir = unit(pose.aim)
  drawGrip(canvas, hand, dir)
  drawBlade(canvas, hand, dir)
  drawGuard(canvas, hand, dir)
}

/**
 * A point `t` pixels from the hand along the dagger, and `side` pixels across it.
 * Every part below is placed with this, so the dagger turns with the pose's aim.
 */
function along(hand, [dx, dy], t, side = 0) {
  return [hand[0] + dx * t - dy * side, hand[1] + dy * t + dx * side]
}

/** The wrapped grip behind the hand, with the gem pommel at its end. */
function drawGrip(canvas, hand, dir) {
  canvas.line(along(hand, dir, -3), along(hand, dir, 1.5), 2.5, WRAP)
  const [px, py] = along(hand, dir, -3.5).map(Math.round)
  canvas.dots([[px, py]], GEM)
}

/** A short pointed blade with a one-pixel shine along its middle. */
function drawBlade(canvas, hand, dir) {
  const base = 2
  const tip = base + BLADE_LENGTH
  canvas.polygon([along(hand, dir, base, 1.3), along(hand, dir, tip - 2, 1.2), along(hand, dir, tip, 0), along(hand, dir, tip - 2, -1.2), along(hand, dir, base, -1.3)], STEEL)
  const [sx, sy] = along(hand, dir, base + 2).map(Math.round)
  canvas.dots([[sx, sy]], SHINE)
}

/** The small gold guard crossing the blade at a right angle. */
function drawGuard(canvas, hand, dir) {
  canvas.line(along(hand, dir, 1.8, -2.5), along(hand, dir, 1.8, 2.5), 1.8, GOLD)
}
