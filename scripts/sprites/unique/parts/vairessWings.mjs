/**
 * Vairess's butterfly wings (n: see-through teal), drawn behind her on every frame of her sheet.
 *
 * Each wing is two lobes, a big rounded upper one and a smaller lower one, both growing back (left)
 * from a root on her upper back. The pose's `wings` (0 to 1) says how far open they are: at 1 they
 * spread wide behind her; as it falls they fold up toward upright, narrower and taller, the way a
 * butterfly's wings look side on mid-flap. Stepping through 1, 0.55, 0.15 is the flutter.
 *
 * The wing nearer to us is drawn last, the far one first, a little higher and darker, so both show.
 * Their fill is see-through ('#rrggbbaa' colours, see parts/vairessLook.mjs), with a solid rim and
 * veins so the shape reads on any background.
 */
import { FAR_WING, WING, WING_SPOT, WING_VEIN } from './vairessLook.mjs'

/** The upper lobe at full spread, as offsets from the wing's root (x back is negative, y up is negative). */
const UPPER_LOBE = [[0, 0], [-1, -6], [-4, -12], [-9, -15], [-14, -14.5], [-16.5, -10], [-15, -4.5], [-9, -0.5]]
/** The lower lobe at full spread: smaller, hanging down and back. */
const LOWER_LOBE = [[0, 1], [-5, 1.5], [-10, 4], [-11.5, 9], [-8.5, 12.5], [-4, 10], [-1, 5]]
/** The veins: lines from the root out to these points on each lobe. */
const VEINS = [[-10, -12], [-14, -6], [-8, 9]]
/** Where the light spot near the tip of the upper lobe sits. */
const SPOT = [-13, -11]
/** How much narrower a wing gets when fully shut (0.3 = a third as wide as when open). */
const SHUT_WIDTH = 0.3
/** How much taller a wing gets when fully shut (0.25 = a quarter taller), as it folds upright. */
const SHUT_STRETCH = 0.25
/** The far wing peeks out this far above and ahead of the near one. */
const FAR_OFFSET = [2, -1]

/** One offset point of a lobe moved for how open the wings are (`spread`, 0 to 1), then placed at the root. */
const wingPoint = ([dx, dy], spread, [rx, ry]) => {
  const width = SHUT_WIDTH + (1 - SHUT_WIDTH) * spread
  const stretch = 1 + SHUT_STRETCH * (1 - spread)
  return [rx + dx * width, ry + dy * stretch]
}

/** One whole wing (both lobes, its veins and its spot) at the root, `spread` open, in colours `mat`. */
const drawWing = (canvas, root, spread, mat) => {
  const place = (point) => wingPoint(point, spread, root)
  canvas.polygon(UPPER_LOBE.map(place), mat)
  canvas.polygon(LOWER_LOBE.map(place), mat)
  for (const tip of VEINS) canvas.line(root, place(tip), 1, { base: WING_VEIN, light: WING_VEIN, shade: WING_VEIN, edge: WING_VEIN }, { edge: false })
  const [sx, sy] = place(SPOT).map(Math.round)
  canvas.dots([[sx, sy], [sx + 1, sy], [sx, sy + 1]], WING_SPOT)
}

/** Both wings, far one first, from her wing root (see vairessParts.mjs joints), `spread` open. */
export const drawWings = (canvas, root, spread) => {
  drawWing(canvas, [root[0] + FAR_OFFSET[0], root[1] + FAR_OFFSET[1]], spread, FAR_WING)
  drawWing(canvas, root, spread, WING)
}
