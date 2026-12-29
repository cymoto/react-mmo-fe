/**
 * A musket with a bayonet: a wooden stock, a long steel barrel with gold
 * bands, a flintlock, and a thin blade fixed past the muzzle.
 *
 * - In the shoot-gun row it's held level at the shoulder with both hands: the butt
 *   tucked against the shoulder, the front hand under the barrel. In the last
 *   frame it fires: a muzzle flash and a puff of smoke, and the gun kicks back a pixel.
 * - In the swing row it's thrust along the pose's aim, bayonet first.
 * - Everywhere else it's carried upright, leaning on the shoulder.
 *
 * Colours match its still picture (public/art/gear/musket.svg, drawn by
 * scripts/draw-weapon-art.mjs).
 *
 * Tiers: the bayonet's blade takes the tier's colour (its edge and point), and
 * on gem tiers a small gem is set into the flintlock's steel plate.
 * draw(canvas, pose, row, options) takes the tier in options.tier (see scripts/sprites/tierParts.mjs).
 */
import { material, POSES, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'musket'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'shoot-gun'

const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const DARK_STEEL = material('#6a7286')
const STEEL = material('#c4cad8')
const IRON = material('#4a505e')
const GOLD = material('#e2b848')

/**
 * Where along the gun each part is, in pixels from the front hand (t = 0).
 * The butt is far behind the hand, the bayonet's point far in front.
 */
const BUTT = -19
const MUZZLE = 6
const BAYONET_TIP = 12

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  if (row === 'shoot-gun') return drawAiming(canvas, pose, row, tier)
  if (row === 'swing') return drawMusket(canvas, ruler(pose.front, pose.aim, -6), tier)
  // Carried upright, leaning forward so it clears the face: the hand holds it near the lock, about 8 pixels behind the front hand's usual grip.
  drawMusket(canvas, ruler(pose.front, [0.45, -1], -8), tier)
}

/** Raised to the shoulder, then aimed level; the last frame fires and kicks back. The back hand sits at the trigger. */
const drawAiming = (canvas, pose, row, tier) => {
  const firing = isLastFrame(pose, row)
  // Kicking back: the spot 1 pixel ahead of the grip now sits in the hand, so the whole gun moves back.
  const kick = firing ? 1 : 0
  // Along the pose's aim: tilted up while it's raised in the first frame, level after that.
  const at = ruler([pose.front[0], pose.front[1] - 2], pose.aim, kick)
  drawMusket(canvas, at, tier)
  if (firing) drawMuzzleFlash(canvas, at)
}

/** The whole gun along a ruler: stock, barrel, lock, then the bayonet. */
const drawMusket = (canvas, at, tier) => {
  drawStock(canvas, at)
  drawBarrel(canvas, at)
  setGems(canvas, [at(-8.5, 1.5)], tier)
  drawBayonet(canvas, at, tier)
}

/** The stock: a wide butt at the back, a narrow wrist, and the fore-end under the barrel. */
const drawStock = (canvas, at) => {
  canvas.polygon([at(BUTT, -3), at(BUTT, 1.5), at(-11, 1), at(1, 1), at(1, -1), at(-10, -1), at(-13, -3)], WOOD)
  canvas.polygon([at(BUTT - 0.5, -3), at(BUTT + 1.5, -3), at(BUTT + 1.5, 1.5), at(BUTT - 0.5, 1.5)], DARK_WOOD, { edge: false })
  // The trigger guard: a small gold loop under the wrist.
  canvas.polygon([at(-11, -1), at(-8, -1), at(-8.5, -2.5), at(-10.5, -2.5)], GOLD, { edge: false })
}

/** The barrel on top of the stock, with two gold bands and the flintlock at its back end. */
const drawBarrel = (canvas, at) => {
  canvas.polygon([at(-9, 0.5), at(MUZZLE, 0.5), at(MUZZLE, 2.5), at(-9, 2.5)], DARK_STEEL)
  for (const t of [-3, 2]) canvas.polygon([at(t, 0), at(t + 1, 0), at(t + 1, 3), at(t, 3)], GOLD, { edge: false })
  canvas.polygon([at(-10, 0), at(-7, 0), at(-7, 3), at(-10, 3)], STEEL)
}

/** The bayonet: an iron socket round the muzzle and a thin blade past it, in the tier's colour (it's all edge). */
const drawBayonet = (canvas, at, tier) => {
  canvas.polygon([at(MUZZLE - 1, 0), at(MUZZLE + 1, 0), at(MUZZLE + 1, 3), at(MUZZLE - 1, 3)], IRON, { edge: false })
  canvas.polygon([at(MUZZLE + 1, 2.5), at(BAYONET_TIP, 1.5), at(MUZZLE + 1, 0.5)], edgeMaterial(tier), { edge: false })
}

/** The shot: a white-hot centre, yellow and orange fire around it, and grey smoke just above. */
const drawMuzzleFlash = (canvas, at) => {
  const [x, y] = at(MUZZLE + 3, 1.5)
  canvas.ellipse(x, y - 3.5, 2.5, 2, material('#b8bcc8'), { edge: false })
  canvas.ellipse(x, y, 3.5, 2.5, material('#f59e0b'), { edge: false, flat: true })
  canvas.ellipse(x, y, 2, 1.5, material('#fde68a'), { edge: false, flat: true })
  canvas.dots([[Math.round(x), Math.round(y)]], '#ffffff')
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from `origin` along `direction`. at(t, side) is the point `t`
 * pixels along it and `side` pixels to its left (for a ruler pointing right,
 * that's up). `held` is which t sits at `origin`: 0 by default, -8 to hold
 * the gun 8 pixels further back along it. Drawing along a ruler means the same parts work at any angle.
 */
const ruler = (origin, direction, held = 0) => {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * (t - held) + uy * side, origin[1] + uy * (t - held) - ux * side]
}

/** True for the last frame of a row (the poses are shared objects, so we can find this one's place). */
const isLastFrame = (pose, row) => {
  return POSES[row].indexOf(pose) === POSES[row].length - 1
}
