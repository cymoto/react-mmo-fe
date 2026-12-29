/**
 * A hand mortar: a short, squat iron tube with gold bands, a flared muzzle
 * ring and a dark opening.
 *
 * - In the shoot-gun row it's held in both hands, tilted up and forward (a mortar
 *   lobs its shot high). In the last frame it fires: the tube kicks back and
 *   a puff of smoke rolls out of the top.
 * - In every other row it's carried at the side in the front hand, muzzle up.
 *
 * Colours match its still picture (public/art/gear/mortar.svg, drawn by
 * scripts/draw-weapon-art.mjs). The still picture's wooden bed is left out:
 * a hero holds the tube itself.
 *
 * Tiers: it has no blade, so its edge is the flared muzzle ring: that takes the
 * tier's colour. On gem tiers two small gems are set into the iron tube.
 * draw(canvas, pose, row, options) takes the tier in options.tier (see scripts/sprites/tierParts.mjs).
 */
import { material, POSES, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'mortar'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'shoot-gun'

const IRON = material('#4a505e')
const DARK_STEEL = material('#6a7286')
const GOLD = material('#e2b848')
const HOLE = material('#15121e')
const SMOKE = material('#c8ccd6')

/** Up and forward, the way the tube points while shooting. */
const AIM_UP = [0.75, -0.66]

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  if (row !== 'shoot-gun') {
    // Held round its middle, muzzle up.
    drawTube(canvas, ruler(pose.front, [0.2, -1]), tier)
    return
  }
  const firing = isLastFrame(pose, row)
  // The front hand is under the middle of the tube, so the tube sits 3 pixels above it.
  // Firing, the tube kicks back 1 pixel (the spot 1 pixel ahead now sits over the hand).
  const at = ruler([pose.front[0], pose.front[1] - 3], AIM_UP, firing ? 1 : 0)
  drawTube(canvas, at, tier)
  if (firing) drawSmokePuff(canvas, at)
}

/**
 * The tube along a ruler (see ruler() below), from its rounded back end
 * (t = -6) to its muzzle (t = 7). `side` is how far from the middle line, so
 * side -3.5 to 3.5 makes it 7 pixels across: short and fat.
 */
const drawTube = (canvas, at, tier) => {
  canvas.ellipse(...at(-5), 3.5, 3.5, IRON)
  canvas.polygon([at(-5, 3.5), at(5, 3.5), at(5, -3.5), at(-5, -3.5)], IRON)
  for (const t of [-3, 1]) canvas.polygon([at(t, 3.5), at(t + 1, 3.5), at(t + 1, -3.5), at(t, -3.5)], GOLD, { edge: false })
  setGems(canvas, [at(-1, 1.5), at(-1, -1.5)], tier)
  // The flared muzzle ring, a bit wider than the tube, in the tier's colour, and the dark opening across its end.
  canvas.polygon([at(4.5, 4.5), at(7, 4.5), at(7, -4.5), at(4.5, -4.5)], edgeMaterial(tier))
  canvas.polygon([at(6.5, 3), at(7.5, 3), at(7.5, -3), at(6.5, -3)], HOLE, { edge: false })
}

/** The shot: a flash of orange at the muzzle and three grey puffs of smoke rolling up out of it. */
const drawSmokePuff = (canvas, at) => {
  // The puffs lean up (side > 0) so they stay inside the 48 x 48 frame.
  canvas.ellipse(...at(10, 1.5), 3, 3, SMOKE, { edge: false })
  canvas.ellipse(...at(12, 4.5), 2.5, 2.5, SMOKE, { edge: false })
  canvas.ellipse(...at(13, 0.5), 2, 2, SMOKE, { edge: false })
  canvas.ellipse(...at(8, 0), 2, 1.5, material('#f59e0b'), { edge: false, flat: true })
  canvas.dots([at(8, 0).map(Math.round)], '#fde68a')
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from `origin` along `direction`. at(t, side) is the point `t`
 * pixels along it and `side` pixels to its left. `held` is which t sits at
 * `origin` (0 by default). Drawing along a ruler means the same parts work at any angle.
 */
const ruler = (origin, direction, held = 0) => {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * (t - held) + uy * side, origin[1] + uy * (t - held) - ux * side]
}

/** True for the last frame of a row (the poses are shared objects, so we can find this one's place). */
const isLastFrame = (pose, row) => {
  return POSES[row].indexOf(pose) === POSES[row].length - 1
}
