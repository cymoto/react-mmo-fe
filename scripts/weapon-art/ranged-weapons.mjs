/** The armory's bow, staff, musket and mortar. */
import { material, SHADOW } from '../pixel-canvas.mjs'
import { STEEL, DARK_STEEL, IRON, GOLD, WOOD, DARK_WOOD, OAK, LEATHER, RED_WRAP, TEAL, LEAF, STRING, SHINE, frame, pen, sparkle, tiltedEllipse, grip, blade } from './tools.mjs'
import { setGems, tierBladeEdges, tierTip } from './tier-parts.mjs'

// Each drawing gets the canvas and its tier's `look` (see tier-parts.mjs): the
// colour of its tips and edges, and the gem to set into its metal on gem tiers.

/**
 * A hunting bow: two curved wooden limbs with gold tips, a wrapped grip, the string, and an arrow across it.
 * Tier: the arrowhead; gems in the gold limb tips.
 */
const huntingBow = (canvas, look) => {
  const cx = 26
  const points = []
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 24
    points.push([cx + Math.cos(a) * 20, 42 + Math.sin(a) * 36])
  }
  // Limbs: thick in the middle, thin at the tips.
  for (let i = 0; i < points.length - 1; i++) {
    const fromMiddle = Math.abs(i - 12) / 12
    canvas.line(points[i], points[i + 1], 6 - fromMiddle * 3, WOOD, { edge: false })
  }
  for (let i = 0; i < points.length - 1; i++) pen(canvas, points[i].map((v, k) => v - (k === 0 ? 1.5 : 0)), points[i + 1].map((v, k) => v - (k === 0 ? 1.5 : 0)), WOOD.light)
  pen(canvas, [cx, 6], [cx, 78], STRING)
  canvas.ellipse(cx, 6, 2.5, 3, GOLD)
  canvas.ellipse(cx, 78, 2.5, 3, GOLD)
  setGems(canvas, look, [[cx + 0.5, 6.5], [cx + 0.5, 78.5]])
  canvas.rect(42, 36, 48, 48, LEATHER)
  for (let y = 38; y < 48; y += 3) pen(canvas, [42, y], [48, y + 1], LEATHER.edge)
  // The arrow, nocked on the string and pointing up and right.
  const f = frame([20, 66], [66, 16])
  canvas.line(f.at(0), f.at(f.length - 6), 2.5, OAK, { edge: false })
  tierTip(canvas, f.points([[f.length - 10, 5], [f.length + 2, 0], [f.length - 10, -5]]), look)
  pen(canvas, f.at(f.length - 9, 3), f.at(f.length, 0.5), look.tip.light)
  for (const side of [1, -1]) canvas.polygon(f.points([[0, 0], [2, side * 4], [10, side * 4], [8, 0]]), RED_WRAP)
  sparkle(canvas, 58, 14, 3)
}

/**
 * An oak staff: a gnarled shaft whose top curls around a glowing teal orb, with leaves.
 * The staff is all wood, so it has a small metal foot (a ferrule) for its tier:
 * the foot's tip takes the tier's colour, and a gold collar above it holds a gem on gem tiers.
 */
const oakStaff = (canvas, look) => {
  const f = frame([14, 80], [50, 18])
  canvas.line(f.at(0), f.at(f.length - 4), 6, OAK)
  for (const [t, side] of [[18, 2], [34, -2]]) canvas.ellipse(...f.at(t, side), 2.5, 2, DARK_WOOD)
  pen(canvas, f.at(2, 2), f.at(f.length - 6, 2), OAK.light)
  drawStaffFoot(canvas, f, look)
  // The orb's glow, the orb, and the branches curling around it.
  canvas.ellipse(52, 15, 13, 13, material('#1f5f5a'), { edge: false, flat: true })
  canvas.ellipse(52, 15, 9, 9, TEAL)
  canvas.ellipse(50, 13, 4, 4, material('#c8fff4'), { edge: false, flat: true })
  canvas.line([46, 26], [40, 12], 4, OAK)
  canvas.line([40, 12], [46, 4], 3.5, OAK)
  canvas.line([50, 26], [63, 20], 4, OAK)
  canvas.line([63, 20], [62, 8], 3.5, OAK)
  canvas.ellipse(38, 28, 4, 2.5, LEAF)
  canvas.ellipse(66, 26, 3.5, 2.5, LEAF)
  sparkle(canvas, 49, 11, 3)
  sparkle(canvas, 64, 4, 2, '#c8fff4')
}

/** The staff's metal foot: a gold collar (with a gem on gem tiers) and a pointed tip in the tier's colour. */
const drawStaffFoot = (canvas, f, look) => {
  canvas.polygon(f.points([[5, 3.5], [8, 3.5], [8, -3.5], [5, -3.5]]), GOLD)
  tierTip(canvas, f.points([[-3, 0], [-1, 3], [5, 3.2], [5, -3.2], [-1, -3]]), look)
  setGems(canvas, look, [f.at(6.5, 0)])
}

/**
 * A musket: wooden stock, long steel barrel with gold bands, flintlock, trigger guard and a bayonet.
 * Tier: the bayonet's blade; gems in the two gold barrel bands.
 */
const musket = (canvas, look) => {
  const f = frame([8, 80], [66, 4])
  // Stock: the wide butt at the bottom, narrowing to the fore-end under the barrel.
  canvas.polygon(f.points([[0, 7], [16, 5], [28, 3], [60, 3], [60, -2], [22, -2], [12, -9], [0, -9]]), WOOD)
  canvas.polygon(f.points([[0, 7], [2, 7], [2, -9], [0, -9]]), DARK_WOOD)
  pen(canvas, f.at(2, 5), f.at(58, 2), WOOD.light)
  // Barrel on top of the stock.
  canvas.polygon(f.points([[24, 5.5], [84, 3.5], [84, 0.5], [24, 1]]), DARK_STEEL)
  pen(canvas, f.at(26, 4.5), f.at(82, 3), STEEL.light)
  for (const t of [40, 58]) canvas.polygon(f.points([[t, 6], [t + 2, 6], [t + 2, -3], [t, -3]]), GOLD)
  setGems(canvas, look, [f.at(41, 1.5), f.at(59, 1.5)])
  // Flintlock and trigger guard.
  canvas.polygon(f.points([[22, 3], [30, 3], [30, -2], [22, -2]]), STEEL)
  canvas.line(f.at(24, 4), f.at(22, 8), 2, IRON, { edge: false })
  canvas.polygon(f.points([[18, -3], [26, -3], [25, -7], [19, -7]]), GOLD, { edge: true })
  canvas.polygon(f.points([[20, -3.5], [24, -3.5], [23.5, -6], [20.5, -6]]), { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  // Bayonet: a socket ring and a long thin blade past the muzzle.
  canvas.polygon(f.points([[80, 5], [84, 5], [84, -1], [80, -1]]), IRON)
  blade(canvas, f, 84, 102, 4)
  tierBladeEdges(canvas, f, 84, 102, 4, look)
  sparkle(canvas, 66, 8, 3)
}

/**
 * A mortar: a squat iron barrel tilted up on a wooden bed, with gold bands, a lit fuse and cannonballs.
 * Tier: the flared muzzle ring; gems in the two gold bands and the pin.
 */
const mortar = (canvas, look) => {
  // The wooden bed and its bolts.
  canvas.polygon([[6, 62], [60, 62], [64, 74], [2, 74]], DARK_WOOD)
  canvas.rect(4, 74, 62, 78, WOOD)
  for (const x of [12, 34, 56]) canvas.ellipse(x, 68, 1.8, 1.8, IRON, { edge: false })
  // The barrel, pointing up and right: a round back end, a straight body,
  // a flared muzzle ring and the dark opening.
  const f = frame([26, 62], [52, 22])
  canvas.ellipse(...f.at(4), 11, 11, IRON)
  canvas.polygon(f.points([[2, 11], [30, 10], [30, -10], [2, -11]]), IRON)
  tierTip(canvas, f.points([[28, 13], [38, 14], [38, -14], [28, -13]]), look)
  for (const t of [10, 20]) canvas.polygon(f.points([[t, 11.5], [t + 3, 11.5], [t + 3, -11.5], [t, -11.5]]), GOLD)
  setGems(canvas, look, [f.at(11.5, 5), f.at(21.5, 5), f.at(11.5, -5), f.at(21.5, -5)])
  tiltedEllipse(canvas, f, 38, 3, 14, look.tip)
  tiltedEllipse(canvas, f, 38.5, 2, 10, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  pen(canvas, f.at(2, 8), f.at(28, 8), IRON.light)
  // The pin it tilts on, sitting in the bed.
  canvas.ellipse(...f.at(8, -1), 3.5, 3.5, GOLD)
  setGems(canvas, look, [f.at(8, -1)])
  // Fuse with a spark at the back.
  pen(canvas, [18, 52], [11, 43], STRING)
  sparkle(canvas, 10, 41, 3, '#fde68a')
  // A small pile of cannonballs.
  for (const [x, y] of [[54, 56], [62, 56], [58, 49]]) canvas.ellipse(x, y, 4, 4, IRON)
  for (const [x, y] of [[52, 54], [60, 54], [56, 47]]) canvas.dots([[x, y]], SHINE)
}

/** Every ranged weapon's (and the staff's) picture, by gear id. */
export const RANGED_WEAPONS = {
  'hunting-bow': huntingBow,
  'oak-staff': oakStaff,
  musket,
  mortar,
}
