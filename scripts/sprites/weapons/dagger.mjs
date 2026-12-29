/**
 * A dagger, drawn in the front hand in every hero pose: a purple gem pommel,
 * a red-wrapped grip, a small gold guard and a short steel blade pointing the
 * way the pose aims. It's shorter than the short sword (its blade is 7 pixels
 * long, the sword's 14). Colours match its still picture, public/art/gear/dagger.svg.
 *
 * Tiers: the blade's cutting edge and point take the tier's colour, and on gem
 * tiers a small gem sits in the middle of the guard.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row, options)`,
 * where `options.tier` is the gear tier to draw (see scripts/sprites/tierParts.mjs).
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { material, unit } from '../frame.mjs'
import { edgeLine, edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'dagger'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const GEM = '#c084fc'
const WRAP = material('#a83a48')
const GOLD = material('#e2b848')
const STEEL = material('#c4cad8')
const SHINE = '#ffffff'

const BLADE_LENGTH = 7

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  const hand = pose.front
  const dir = unit(pose.aim)
  drawGrip(canvas, hand, dir)
  drawBlade(canvas, hand, dir, tier)
  drawGuard(canvas, hand, dir, tier)
}

/**
 * A point `t` pixels from the hand along the dagger, and `side` pixels across it.
 * Every part below is placed with this, so the dagger turns with the pose's aim.
 */
const along = (hand, [dx, dy], t, side = 0) => {
  return [hand[0] + dx * t - dy * side, hand[1] + dy * t + dx * side]
}

/** The wrapped grip behind the hand, with the gem pommel at its end. */
const drawGrip = (canvas, hand, dir) => {
  canvas.line(along(hand, dir, -3), along(hand, dir, 1.5), 2.5, WRAP)
  const [px, py] = along(hand, dir, -3.5).map(Math.round)
  canvas.dots([[px, py]], GEM)
}

/** A short pointed blade with a one-pixel shine along its middle, and its cutting edge and point in the tier's colour. */
const drawBlade = (canvas, hand, dir, tier) => {
  const base = 2
  const tip = base + BLADE_LENGTH
  canvas.polygon([along(hand, dir, base, 1.3), along(hand, dir, tip - 2, 1.2), along(hand, dir, tip, 0), along(hand, dir, tip - 2, -1.2), along(hand, dir, base, -1.3)], STEEL)
  const edge = edgeMaterial(tier)
  edgeLine(canvas, along(hand, dir, base + 1, -0.8), along(hand, dir, tip - 1, -0.3), edge.base)
  canvas.polygon([along(hand, dir, tip - 2.5, 1), along(hand, dir, tip, 0), along(hand, dir, tip - 2.5, -1)], edge, { edge: false })
  const [sx, sy] = along(hand, dir, base + 2).map(Math.round)
  canvas.dots([[sx, sy]], SHINE)
}

/** The small gold guard crossing the blade at a right angle, with a gem in its middle on gem tiers. */
const drawGuard = (canvas, hand, dir, tier) => {
  canvas.line(along(hand, dir, 1.8, -2.5), along(hand, dir, 1.8, 2.5), 1.8, GOLD)
  setGems(canvas, [along(hand, dir, 1.8)], tier)
}
