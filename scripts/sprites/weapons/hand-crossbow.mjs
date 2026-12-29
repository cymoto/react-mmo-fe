/**
 * A hand crossbow: a short wooden stock with a small steel bow (the "prod")
 * across its front and a bolt lying on top.
 *
 * - In the shoot-gun row it's held level, out in front, in the front hand. The
 *   string is pulled back to the catch for the first three frames, and in the
 *   last frame the string snaps forward and the bolt flies off to the right.
 * - In every other row it hangs from the front hand, pointing the way the
 *   pose aims (down at the side when idle or walking), still loaded.
 *
 * Colours match its still picture (public/art/gear/hand-crossbow.svg, drawn
 * by scripts/draw-weapon-art.mjs).
 *
 * Tiers: the tips of the steel bow and the bolt's head take the tier's colour,
 * and on gem tiers a small gem sits where the bow meets the stock.
 * draw(canvas, pose, row, options) takes the tier in options.tier (see scripts/sprites/tierParts.mjs).
 */
import { material, POSES, stringLine, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'hand-crossbow'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'shoot-gun'

const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
// A little lighter than the still picture's dark steel, so the small bow shows up at this size.
const DARK_STEEL = material('#8a93a8')
// Lighter than the stock, so the bolt lying on it can be told apart (the same colour as the hunting bow's arrow).
const BOLT_SHAFT = material('#c8a46a')

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  if (row !== 'shoot-gun') {
    drawCrossbow(canvas, ruler(pose.front, pose.aim), { loaded: true, tier })
    return
  }
  // Level, sitting just on top of the hand. `fired` is the last frame of the row.
  const fired = isLastFrame(pose, row)
  // Along the pose's aim: tilted up while it's raised in the first frame, level after that.
  const level = ruler([pose.front[0], pose.front[1] - 2], pose.aim)
  drawCrossbow(canvas, level, { loaded: !fired, tier })
  if (fired) drawFlyingBolt(canvas, level, tier)
}

/**
 * The crossbow along a ruler (see ruler() below): the stock runs from a little
 * behind the hand (t = -5) to the front (t = 7), with the bow across its front end.
 */
const drawCrossbow = (canvas, at, { loaded, tier }) => {
  // The grip hangs below the back of the stock, then the stock itself.
  canvas.polygon([at(-4, 0), at(-1, 0), at(-2, -4), at(-4, -4)], DARK_WOOD)
  canvas.line(at(-5, 0), at(7, 0), 3, WOOD)
  // The bow: two short steel arms bending forward from the front of the stock.
  const topTip = at(5, 5)
  const bottomTip = at(5, -5)
  canvas.line(topTip, at(7, 0), 2, DARK_STEEL, { edge: false })
  canvas.line(at(7, 0), bottomTip, 2, DARK_STEEL, { edge: false })
  // The bow's tips are its metal edges, so they take the tier's colour.
  canvas.line(at(5.6, 3.5), topTip, 2, edgeMaterial(tier), { edge: false })
  canvas.line(at(5.6, -3.5), bottomTip, 2, edgeMaterial(tier), { edge: false })
  setGems(canvas, [at(7, 0)], tier)
  // The string: pulled back to the catch (t = 0) when loaded, straight across when let go.
  const stringMiddle = loaded ? at(0, 1) : at(5, 0)
  for (const tip of [topTip, bottomTip]) stringLine(canvas, round(tip), round(stringMiddle))
  if (loaded) drawBolt(canvas, at, 0, 1.5, tier)
}

/** A bolt from `start` to `start + 8` along the ruler, `side` up from the middle: a wooden shaft and a head in the tier's colour. */
const drawBolt = (canvas, at, start, side, tier) => {
  canvas.line(at(start, side), at(start + 6, side), 1.5, BOLT_SHAFT, { edge: false })
  canvas.polygon([at(start + 6, side + 1.5), at(start + 8.5, side), at(start + 6, side - 1.5)], edgeMaterial(tier), { edge: false })
}

/** The bolt that was just shot, further ahead, with a few streaks behind it to show it's moving fast. */
const drawFlyingBolt = (canvas, at, tier) => {
  drawBolt(canvas, at, 4, 1.5, tier)
  for (const t of [1, 2]) canvas.set(...round(at(t, 1.5)), '#e8e2d0')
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

/** True for the last frame of a row (the poses are shared objects, so we can find this one's place). */
const isLastFrame = (pose, row) => {
  return POSES[row].indexOf(pose) === POSES[row].length - 1
}

const round = ([x, y]) => {
  return [Math.round(x), Math.round(y)]
}
