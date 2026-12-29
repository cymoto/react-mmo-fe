/**
 * An oak staff: a tall gnarled shaft whose top curls around a teal orb, with
 * a leaf growing from the curl.
 *
 * - In the cast row it's held up and tilted forward, and the orb lights up:
 *   dim in frame 0, glowing in frame 1, brightest (a big halo and sparkles)
 *   in frame 2, fading in frame 3.
 * - In the swing row it's swung along the pose's aim, orb first.
 * - Everywhere else it's a walking staff: upright in the front hand, its foot near the ground.
 *
 * Colours match its still picture (public/art/gear/oak-staff.svg, drawn by
 * scripts/draw-weapon-art.mjs).
 *
 * Tiers: the staff is wood, so its metal is a cap on its foot and a band where
 * the curl starts: those take the tier's colour. On gem tiers a small gem is
 * set into the band. draw(canvas, pose, row, options) takes the tier in
 * options.tier (see scripts/sprites/tierParts.mjs).
 */
import { material, POSES, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'oak-staff'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'cast'

const OAK = material('#7a5434')
const DARK_WOOD = material('#6a4024')
const LEAF = material('#5aa84a')
const TEAL = material('#5eead4')
const GLOW_DIM = material('#1f5f5a')
const GLOW_MID = material('#1f8a80')
const GLOW_BRIGHT = material('#2dd4bf')
const ORB_CORE = '#c8fff4'

/** How far the staff reaches above the hand (to the orb) and below it (to its foot). */
const TOP = 17
const FOOT = -13

/** How bright the orb is in each cast frame: 0 = not lit, 3 = brightest. */
const CAST_GLOW = [0, 1, 3, 2]

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  if (row === 'cast') {
    const frame = POSES[row].indexOf(pose)
    // Frame 0 still holds it upright; after that it tilts forward toward the target.
    // The hand slides 5 pixels up the shaft (held = 5) so the raised orb and its glow stay inside the frame.
    const tilt = frame === 0 ? [0.2, -1] : [0.3, -1]
    drawStaff(canvas, ruler(pose.front, tilt, 5), CAST_GLOW[frame], tier)
    return
  }
  // Swung, it's held further up still, so the orb end stays near the hand and inside the frame.
  if (row === 'swing') return drawStaff(canvas, ruler(pose.front, pose.aim, 8), 0, tier)
  // Leaning a little forward, so the orb sits beside the face rather than over it.
  drawStaff(canvas, ruler(pose.front, [0.2, -1]), 0, tier)
}

/** The whole staff along a ruler (t = 0 at the hand, up toward the orb), with the orb lit to `glow`. */
const drawStaff = (canvas, at, glow, tier) => {
  canvas.line(at(FOOT), at(TOP - 2), 2.5, OAK)
  // Two dark knots on the shaft, like the still picture's.
  for (const t of [-7, 6]) canvas.dots([at(t, 0).map(Math.round)], DARK_WOOD.base)
  drawMetalFittings(canvas, at, tier)
  drawGlow(canvas, at(TOP + 1), glow)
  drawOrb(canvas, at(TOP + 1))
  drawCurl(canvas, at)
  if (glow === 3) drawSparkles(canvas, at(TOP + 1))
}

/** The metal cap on the staff's foot and the band below the curl, in the tier's colour (a gem in the band on gem tiers). */
const drawMetalFittings = (canvas, at, tier) => {
  const metal = edgeMaterial(tier)
  canvas.line(at(FOOT), at(FOOT + 2), 3, metal, { edge: false })
  canvas.line(at(TOP - 4), at(TOP - 2.5), 3.2, metal, { edge: false })
  setGems(canvas, [at(TOP - 3.2)], tier)
}

/** The light around the orb: nothing when unlit, a small halo, then a bigger one with a dim outer ring (brightest at 3). */
const drawGlow = (canvas, [x, y], glow) => {
  if (glow === 0) return
  if (glow >= 2) canvas.ellipse(x, y, glow + 3, glow + 3, GLOW_DIM, { edge: false, flat: true })
  const inner = glow === 3 ? GLOW_BRIGHT : GLOW_MID
  canvas.ellipse(x, y, glow + 2.5, glow + 2.5, inner, { edge: false, flat: true })
}

/** The teal orb with its pale shine in the top-left. */
const drawOrb = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 2.5, 2.5, TEAL, { edge: false })
  canvas.dots([[Math.round(x - 1), Math.round(y - 1)]], ORB_CORE)
}

/** Two thin branches curling up around the orb from the top of the shaft, and a leaf on one of them. */
const drawCurl = (canvas, at) => {
  canvas.line(at(TOP - 2), at(TOP, 3), 1.5, OAK, { edge: false })
  canvas.line(at(TOP, 3), at(TOP + 3.5, 2), 1.2, OAK, { edge: false })
  canvas.line(at(TOP - 2), at(TOP, -3), 1.5, OAK, { edge: false })
  canvas.line(at(TOP, -3), at(TOP + 3.5, -2), 1.2, OAK, { edge: false })
  canvas.ellipse(...at(TOP - 3, -3), 1.6, 1, LEAF, { edge: false })
}

/** At the brightest moment: small four-pointed sparkles around the orb. */
const drawSparkles = (canvas, [x, y]) => {
  for (const [dx, dy] of [[-6, -3], [5, -5], [6, 3]]) {
    const cx = Math.round(x + dx)
    const cy = Math.round(y + dy)
    canvas.dots([[cx, cy], [cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]], '#ffffff')
  }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from `origin` along `direction`. at(t, side) is the point `t`
 * pixels along it and `side` pixels to its left. `held` is which t sits at
 * `origin` (0 by default). Drawing along a ruler means the same staff works at any angle.
 */
const ruler = (origin, direction, held = 0) => {
  const [ux, uy] = unit(direction)
  return (t, side = 0) => [origin[0] + ux * (t - held) + uy * side, origin[1] + uy * (t - held) - ux * side]
}
