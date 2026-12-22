/**
 * Draws the weapon pictures (public/art/gear/<weapon id>.svg) in the same
 * anime pixel style and size as the armor: 72 x 84 pixels, shaded part by
 * part with light from the top left, with shines, gems and sparkles.
 * Run it with:  node scripts/draw-weapon-art.mjs
 * (Armor is drawn by scripts/draw-armor-art.mjs; spells and grid tiles by
 * scripts/draw-gear-art.mjs. The canvas they share is scripts/pixel-canvas.mjs.)
 *
 * Long weapons lie on a slant from the bottom left to the top right, so they
 * fill the tall picture. To draw along a slant, each weapon uses a "frame":
 * a ruler laid along the weapon. A point in the frame is [how far along, how
 * far to the side], and the frame turns it into a pixel position. That way a
 * blade is just "8 wide at the guard, a point at the tip", whatever the angle.
 *
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, SHADOW, tint } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'gear')
const WIDTH = 72
const HEIGHT = 84

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const STEEL = material('#c4cad8')
const DARK_STEEL = material('#6a7286')
const IRON = material('#4a505e')
const GOLD = material('#e2b848')
const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const OAK = material('#7a5434')
const LEATHER = material('#7a4a2c')
const BLUE_WRAP = material('#3a5aa8')
const RED_WRAP = material('#a83a48')
const TEAL = material('#5eead4')
const SHIELD_BLUE = material('#2e4f9e')
const LEAF = material('#5aa84a')
const STRING = '#e8e0c8'
const SHINE = '#ffffff'

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------

/**
 * A ruler laid from one pixel position to another. at(t, side) is the pixel
 * `t` along the ruler and `side` to its left (negative = right).
 */
function frame([x0, y0], [x1, y1]) {
  const length = Math.hypot(x1 - x0, y1 - y0)
  const ux = (x1 - x0) / length
  const uy = (y1 - y0) / length
  const at = (t, side = 0) => [x0 + ux * t + uy * side, y0 + uy * t - ux * side]
  return { length, at, points: (list) => list.map(([t, side]) => at(t, side)) }
}

/** A one-pixel line in a single colour (strings, shine streaks, fuller grooves). */
function pen(canvas, [x0, y0], [x1, y1], color) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1
  for (let i = 0; i <= steps; i++) canvas.set(Math.round(x0 + ((x1 - x0) * i) / steps - 0.5), Math.round(y0 + ((y1 - y0) * i) / steps - 0.5), color)
}

/** A four-pointed anime sparkle: a bright centre with short rays. */
function sparkle(canvas, x, y, size = 3, color = SHINE) {
  canvas.set(x, y, color)
  for (let i = 1; i <= size; i++) {
    const ray = i === size ? tint(color, -0.15) : color
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) canvas.set(x + dx * i, y + dy * i, ray)
  }
}

/** A round gem with a white shine in its top-left corner. */
function gem(canvas, x, y, radius, color) {
  canvas.ellipse(x, y, radius, radius, material(color))
  canvas.dots([[Math.round(x - radius / 2), Math.round(y - radius / 2)]], SHINE)
}

/** An ellipse turned to lie across the frame at `t` (a muzzle seen from the side). */
function tiltedEllipse(canvas, f, t, along, across, mat, options) {
  const points = []
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24
    points.push(f.at(t + Math.cos(a) * along, Math.sin(a) * across))
  }
  canvas.polygon(points, mat, options)
}

/** A grip: a rod along the frame with darker wrap bands across it every few pixels. */
function grip(canvas, f, from, to, width, wrap) {
  canvas.polygon(f.points([[from, width / 2], [to, width / 2], [to, -width / 2], [from, -width / 2]]), wrap)
  for (let t = from + 2; t < to - 1; t += 3) pen(canvas, f.at(t, width / 2 - 0.5), f.at(t + 1.5, -width / 2 + 0.5), wrap.edge)
}

/**
 * A blade along the frame: `width` wide at `from`, keeping most of its width
 * until near the tip, then coming to a point. A groove (the fuller) runs down
 * the middle, and a bright line runs along the lit edge.
 */
function blade(canvas, f, from, to, width, mat = STEEL) {
  const half = width / 2
  const shoulder = to - width * 1.4
  canvas.polygon(f.points([[from, half], [shoulder, half], [to, 0], [shoulder, -half], [from, -half]]), mat)
  pen(canvas, f.at(from + 2, 0), f.at(shoulder - 2, 0), mat.shade)
  pen(canvas, f.at(from + 1, half - 1), f.at(shoulder, half - 1), SHINE)
}

// ---------------------------------------------------------------------------
// The weapons
// ---------------------------------------------------------------------------

/** A knobbly wooden club: a wrapped handle widening to a heavy, knotted head. */
function woodenClub(canvas) {
  const f = frame([16, 76], [56, 12])
  canvas.polygon(f.points([[4, 3], [26, 4], [44, 9], [58, 10], [64, 7], [66, 0], [64, -7], [58, -10], [44, -9], [26, -4], [4, -3]]), WOOD)
  canvas.ellipse(...f.at(3), 4.5, 4.5, DARK_WOOD)
  grip(canvas, f, 5, 22, 7, LEATHER)
  // Two knots in the head, and a shine along its lit side.
  for (const [t, side, r] of [[42, -3, 2.5], [56, 3, 2]]) canvas.ellipse(...f.at(t, side), r, r, DARK_WOOD)
  pen(canvas, f.at(30, 3), f.at(60, 8), WOOD.light)
  // Iron studs.
  for (const [t, side] of [[48, 7], [56, -7], [62, 3]]) canvas.ellipse(...f.at(t, side), 1.6, 1.6, IRON, { edge: false })
}

/** A dagger: a gem pommel, a wrapped grip, a curved gold guard and a short shining blade. */
function dagger(canvas) {
  const f = frame([20, 70], [54, 16])
  gem(canvas, ...f.at(2), 4, '#c084fc')
  grip(canvas, f, 5, 18, 5, RED_WRAP)
  canvas.polygon(f.points([[18, 10], [21, 11], [22, 6], [21, 0], [22, -6], [21, -11], [18, -10], [19, 0]]), GOLD)
  gem(canvas, ...f.at(20, 0), 2, '#5eead4')
  blade(canvas, f, 22, f.length + 4, 9)
  sparkle(canvas, ...f.at(f.length - 2, 2).map(Math.round), 3)
}

/** A short sword: gold pommel and guard with a gem, a blue-wrapped grip and a long steel blade. */
function shortSword(canvas) {
  const f = frame([14, 78], [60, 8])
  canvas.ellipse(...f.at(2), 4, 4, GOLD)
  grip(canvas, f, 4, 18, 5, BLUE_WRAP)
  canvas.polygon(f.points([[17, 14], [21, 14], [22, 4], [21, -14], [17, -14], [18, 0]]), GOLD)
  gem(canvas, ...f.at(19.5, 0), 2.5, '#60a5fa')
  blade(canvas, f, 22, f.length + 2, 10)
  sparkle(canvas, ...f.at(f.length - 6, 4).map(Math.round), 4)
}

/** A sword and shield: the sword slanting behind a big kite shield with a gold rim and a teal emblem. */
function swordAndShield(canvas) {
  const f = frame([40, 80], [64, 6])
  canvas.ellipse(...f.at(2), 3.5, 3.5, GOLD)
  grip(canvas, f, 4, 15, 5, BLUE_WRAP)
  canvas.polygon(f.points([[14, 11], [17, 11], [17, -11], [14, -11]]), GOLD)
  blade(canvas, f, 17, f.length + 2, 8)
  // The shield: gold rim, blue face, then the emblem and a shine.
  const rim = [[6, 24], [44, 20], [46, 46], [26, 72], [6, 48]]
  const face = [[9, 27], [41, 23], [43, 45], [26, 67], [9, 46]]
  canvas.polygon(rim, GOLD)
  canvas.polygon(face, SHIELD_BLUE)
  canvas.rect(23, 29, 27, 58, TEAL)
  canvas.rect(13, 38, 38, 42, TEAL)
  gem(canvas, 25, 40, 3.5, '#e8f4ff')
  pen(canvas, [12, 30], [20, 29], SHINE)
  pen(canvas, [11, 32], [11, 42], tint(SHIELD_BLUE.base, 0.45))
  sparkle(canvas, 60, 14, 3)
}

/** A hunting bow: two curved wooden limbs with gold tips, a wrapped grip, the string, and an arrow across it. */
function huntingBow(canvas) {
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
  canvas.rect(42, 36, 48, 48, LEATHER)
  for (let y = 38; y < 48; y += 3) pen(canvas, [42, y], [48, y + 1], LEATHER.edge)
  // The arrow, nocked on the string and pointing up and right.
  const f = frame([20, 66], [66, 16])
  canvas.line(f.at(0), f.at(f.length - 6), 2.5, OAK, { edge: false })
  canvas.polygon(f.points([[f.length - 8, 4], [f.length + 1, 0], [f.length - 8, -4]]), STEEL)
  for (const side of [1, -1]) canvas.polygon(f.points([[0, 0], [2, side * 4], [10, side * 4], [8, 0]]), RED_WRAP)
  sparkle(canvas, 63, 19, 3)
}

/** An oak staff: a gnarled shaft whose top curls around a glowing teal orb, with leaves. */
function oakStaff(canvas) {
  const f = frame([14, 80], [50, 18])
  canvas.line(f.at(0), f.at(f.length - 4), 6, OAK)
  for (const [t, side] of [[18, 2], [34, -2]]) canvas.ellipse(...f.at(t, side), 2.5, 2, DARK_WOOD)
  pen(canvas, f.at(2, 2), f.at(f.length - 6, 2), OAK.light)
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

/** A holy mace: a wrapped handle and a flanged gold head with a glowing white halo and a blue gem. */
function holyMace(canvas) {
  const f = frame([18, 78], [50, 20])
  canvas.ellipse(...f.at(2), 3.5, 3.5, GOLD)
  grip(canvas, f, 4, 22, 5, BLUE_WRAP)
  canvas.line(f.at(22), f.at(f.length - 6), 5, DARK_STEEL)
  // The halo behind the head.
  canvas.ellipse(51, 19, 18, 18, material('#fff6c8'), { edge: false, flat: true })
  canvas.ellipse(51, 19, 15, 15, material('#fffdf0'), { edge: false, flat: true })
  // Flanges around the head, then the head and its gem.
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6 + 0.3
    canvas.polygon([[51 + Math.cos(a - 0.35) * 7, 19 + Math.sin(a - 0.35) * 7], [51 + Math.cos(a) * 14, 19 + Math.sin(a) * 14], [51 + Math.cos(a + 0.35) * 7, 19 + Math.sin(a + 0.35) * 7]], GOLD)
  }
  canvas.ellipse(51, 19, 8, 8, GOLD)
  gem(canvas, 51, 19, 3.5, '#4a78c8')
  sparkle(canvas, 40, 8, 3)
  sparkle(canvas, 64, 32, 2)
}

/** A great axe: a long wooden haft with gold bands and a huge double crescent blade at the top. */
function greatAxe(canvas) {
  const f = frame([12, 80], [56, 8])
  canvas.line(f.at(0), f.at(f.length), 6, WOOD)
  pen(canvas, f.at(2, 2), f.at(f.length - 2, 2), WOOD.light)
  for (const t of [8, 14, 50]) canvas.polygon(f.points([[t, 4], [t + 3, 4], [t + 3, -4], [t, -4]]), GOLD)
  // Each blade: a wide crescent, its neck on the haft and its cutting edge curving out.
  for (const side of [1, -1]) {
    const edge = []
    for (let i = 0; i <= 12; i++) {
      const a = -1 + (2 * i) / 12
      edge.push([62 + a * 18, side * (21 + (1 - a * a) * 6)])
    }
    canvas.polygon(f.points([[54, side * 4], [46, side * 14], ...edge, [78, side * 14], [70, side * 4]]), STEEL)
    pen(canvas, ...f.points([[48, side * 20], [62, side * 25]]), SHINE)
    pen(canvas, ...f.points([[56, side * 9], [68, side * 9]]), STEEL.shade)
  }
  canvas.polygon(f.points([[54, 5], [72, 5], [72, -5], [54, -5]]), DARK_STEEL)
  gem(canvas, ...f.at(63, 0), 3, '#f87171')
  sparkle(canvas, 64, 6, 3)
}

/** A musket: wooden stock, long steel barrel with gold bands, flintlock, trigger guard and a bayonet. */
function musket(canvas) {
  const f = frame([8, 80], [66, 4])
  // Stock: the wide butt at the bottom, narrowing to the fore-end under the barrel.
  canvas.polygon(f.points([[0, 7], [16, 5], [28, 3], [60, 3], [60, -2], [22, -2], [12, -9], [0, -9]]), WOOD)
  canvas.polygon(f.points([[0, 7], [2, 7], [2, -9], [0, -9]]), DARK_WOOD)
  pen(canvas, f.at(2, 5), f.at(58, 2), WOOD.light)
  // Barrel on top of the stock.
  canvas.polygon(f.points([[24, 5.5], [84, 3.5], [84, 0.5], [24, 1]]), DARK_STEEL)
  pen(canvas, f.at(26, 4.5), f.at(82, 3), STEEL.light)
  for (const t of [40, 58]) canvas.polygon(f.points([[t, 6], [t + 2, 6], [t + 2, -3], [t, -3]]), GOLD)
  // Flintlock and trigger guard.
  canvas.polygon(f.points([[22, 3], [30, 3], [30, -2], [22, -2]]), STEEL)
  canvas.line(f.at(24, 4), f.at(22, 8), 2, IRON, { edge: false })
  canvas.polygon(f.points([[18, -3], [26, -3], [25, -7], [19, -7]]), GOLD, { edge: true })
  canvas.polygon(f.points([[20, -3.5], [24, -3.5], [23.5, -6], [20.5, -6]]), { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  // Bayonet: a socket ring and a long thin blade past the muzzle.
  canvas.polygon(f.points([[80, 5], [84, 5], [84, -1], [80, -1]]), IRON)
  blade(canvas, f, 84, 102, 4)
  sparkle(canvas, 66, 8, 3)
}

/** A mortar: a squat iron barrel tilted up on a wooden bed, with gold bands, a lit fuse and cannonballs. */
function mortar(canvas) {
  // The wooden bed and its bolts.
  canvas.polygon([[6, 62], [60, 62], [64, 74], [2, 74]], DARK_WOOD)
  canvas.rect(4, 74, 62, 78, WOOD)
  for (const x of [12, 34, 56]) canvas.ellipse(x, 68, 1.8, 1.8, IRON, { edge: false })
  // The barrel, pointing up and right: a round back end, a straight body,
  // a flared muzzle ring and the dark opening.
  const f = frame([26, 62], [52, 22])
  canvas.ellipse(...f.at(4), 11, 11, IRON)
  canvas.polygon(f.points([[2, 11], [30, 10], [30, -10], [2, -11]]), IRON)
  canvas.polygon(f.points([[28, 13], [38, 14], [38, -14], [28, -13]]), DARK_STEEL)
  for (const t of [10, 20]) canvas.polygon(f.points([[t, 11.5], [t + 3, 11.5], [t + 3, -11.5], [t, -11.5]]), GOLD)
  tiltedEllipse(canvas, f, 38, 3, 14, DARK_STEEL)
  tiltedEllipse(canvas, f, 38.5, 2, 10, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  pen(canvas, f.at(2, 8), f.at(28, 8), IRON.light)
  // The pin it tilts on, sitting in the bed.
  canvas.ellipse(...f.at(8, -1), 3.5, 3.5, GOLD)
  // Fuse with a spark at the back.
  pen(canvas, [18, 52], [11, 43], STRING)
  sparkle(canvas, 10, 41, 3, '#fde68a')
  // A small pile of cannonballs.
  for (const [x, y] of [[54, 56], [62, 56], [58, 49]]) canvas.ellipse(x, y, 4, 4, IRON)
  for (const [x, y] of [[52, 54], [60, 54], [56, 47]]) canvas.dots([[x, y]], SHINE)
}

const WEAPONS = {
  'wooden-club': woodenClub,
  dagger,
  'short-sword': shortSword,
  'sword-and-shield': swordAndShield,
  'hunting-bow': huntingBow,
  'oak-staff': oakStaff,
  'holy-mace': holyMace,
  'great-axe': greatAxe,
  musket,
  mortar,
}

/** Draws one weapon, then the dark outline around it. */
function drawWeapon(draw) {
  const canvas = new Canvas(WIDTH, HEIGHT)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(WEAPONS)) writeFileSync(join(OUT_DIR, `${id}.svg`), drawWeapon(draw))
console.log('Drew', Object.keys(WEAPONS).length, 'weapons at', `${WIDTH} x ${HEIGHT}.`)
