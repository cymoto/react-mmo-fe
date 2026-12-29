/**
 * A hunting bow: held upright in the front hand with its string pulled to the
 * back hand in the shoot-bow row, and carried down everywhere else.
 *
 * Tiers: the bow is wood, so its metal is a cap on each limb's tip and the
 * nocked arrow's head: those take the tier's colour. On gem tiers a small gem
 * is set into the grip. draw(canvas, pose, row, options) takes the tier in
 * options.tier (see scripts/sprites/tierParts.mjs).
 */
import { material, stringLine } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'hunting-bow'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'shoot-bow'

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  const wood = material('#8a5a2b')
  const [hx, hy] = pose.front
  if (row !== 'shoot-bow') {
    canvas.line([hx - 1, hy - 6], [hx + 2, hy + 8], 2.5, wood)
    drawTipCaps(canvas, [[hx - 1, hy - 6], [hx + 2, hy + 8]], tier)
    setGems(canvas, [[hx, hy]], tier)
    return
  }
  const top = [hx + 1, hy - 11]
  const bottom = [hx + 1, hy + 11]
  canvas.line(top, [hx + 3, hy], 2.5, wood)
  canvas.line([hx + 3, hy], bottom, 2.5, wood)
  drawTipCaps(canvas, [top, bottom], tier)
  setGems(canvas, [[hx + 3, hy - 1]], tier)
  // The string goes from each tip to the back hand, which pulls it.
  for (const tip of [top, bottom]) stringLine(canvas, tip, pose.back)
  // An arrow sits on the string until it's let go (the last frame, when the back hand flicks back past x 21).
  if (pose.back[0] > 21) drawArrow(canvas, pose.back, [hx + 7, hy], tier)
}

/** A metal cap on each limb's tip: two pixels in the tier's colour. */
const drawTipCaps = (canvas, tips, tier) => {
  const cap = edgeMaterial(tier)
  for (const [x, y] of tips) canvas.dots([[Math.round(x), Math.round(y)], [Math.round(x) + 1, Math.round(y)]], cap.base)
}

/** The nocked arrow: a wooden shaft from the string, and a small head in the tier's colour past the bow. */
const drawArrow = (canvas, nock, [x, y], tier) => {
  canvas.line(nock, [x, y], 1.5, material('#c8a46a'), { edge: false })
  canvas.dots([[x, y], [x + 1, y], [x, y - 1], [x, y + 1]], edgeMaterial(tier).base)
}
