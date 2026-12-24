/**
 * Draws the weapon pictures (public/art/gear/<weapon id>.svg), and the
 * enemies' own weapons (public/art/enemy-weapons/<id>.svg), in the same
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
const ENEMY_OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'enemy-weapons')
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

/**
 * A lance and shield: a long, thick wooden lance standing just to the right
 * of a big kite shield, so the whole lance shows. The lance has a gold butt
 * cap, a blue-wrapped grip, a steel cone (the vamplate) guarding the hand, a
 * wooden shaft that thins toward the top, a teal pennant, and a long steel
 * point with a ridge down its middle and a shine along its edge. The shield
 * has a gold rim and a teal emblem.
 */
function lanceAndShield(canvas) {
  const f = frame([35, 82], [66, 4])
  const tip = f.length + 1
  drawLance(canvas, f, tip)
  drawPennant(canvas, f, tip)
  drawLancePoint(canvas, f, tip)
  drawKiteShield(canvas)
  sparkle(canvas, ...f.at(tip - 8, 9).map(Math.round), 3)
}

/** The lance along the ruler, from its gold butt cap up to where the point fits on. */
function drawLance(canvas, f, tip) {
  canvas.ellipse(...f.at(2.5), 3.5, 3.5, GOLD)
  grip(canvas, f, 4, 17, 6, BLUE_WRAP)
  // The shaft: thick by the hand, thinner toward the point, with a lit streak down one side.
  canvas.polygon(f.points([[25, 4], [tip - 24, 3], [tip - 24, -3], [25, -4]]), WOOD)
  pen(canvas, f.at(27, 1.8), f.at(tip - 26, 1.2), WOOD.light)
  // The vamplate: a steel cone that guards the hand, with a gold rim at its wide end and a shine.
  canvas.polygon(f.points([[16, 8], [19, 8], [29, 3.5], [29, -3.5], [19, -8], [16, -8]]), STEEL)
  canvas.polygon(f.points([[16, 8], [19, 8], [19, -8], [16, -8]]), GOLD)
  pen(canvas, f.at(20, 5.5), f.at(27, 2.5), SHINE)
}

/**
 * The iron collar where the point fits on, then the point itself: a long
 * steel leaf that swells and comes to a sharp tip, a dark ridge down its
 * middle, and a bright shine along its lit edge.
 */
function drawLancePoint(canvas, f, tip) {
  canvas.polygon(f.points([[tip - 26, 4], [tip - 22, 4], [tip - 22, -4], [tip - 26, -4]]), IRON)
  pen(canvas, f.at(tip - 24, 3), f.at(tip - 24, -3), STEEL.light)
  canvas.polygon(f.points([[tip - 22, 4], [tip - 14, 6.5], [tip, 0], [tip - 14, -6.5], [tip - 22, -4]]), STEEL)
  pen(canvas, f.at(tip - 21, 0), f.at(tip - 2, 0), DARK_STEEL.base)
  pen(canvas, f.at(tip - 20, 2.5), f.at(tip - 13, 4.2), SHINE)
  pen(canvas, f.at(tip - 13, 4.2), f.at(tip - 2, 0.6), SHINE)
}

/** A teal swallow-tailed flag tied to the shaft just below the point, blowing out to the left. */
function drawPennant(canvas, f, tip) {
  const from = tip - 27
  canvas.polygon(f.points([[from, 2], [from - 12, 2], [from - 15, 13], [from - 8, 8], [from - 3, 14]]), TEAL)
}

/** The kite shield in front of the weapon: gold rim, blue face, then the emblem and a shine. */
function drawKiteShield(canvas) {
  const rim = [[6, 24], [44, 20], [46, 46], [26, 72], [6, 48]]
  const face = [[9, 27], [41, 23], [43, 45], [26, 67], [9, 46]]
  canvas.polygon(rim, GOLD)
  canvas.polygon(face, SHIELD_BLUE)
  canvas.rect(23, 29, 27, 58, TEAL)
  canvas.rect(13, 38, 38, 42, TEAL)
  gem(canvas, 25, 40, 3.5, '#e8f4ff')
  pen(canvas, [12, 30], [20, 29], SHINE)
  pen(canvas, [11, 32], [11, 42], tint(SHIELD_BLUE.base, 0.45))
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

/**
 * A great hammer: a huge two-handed war hammer, bigger than the great axe. A long, thick
 * haft with a leather grip and an iron butt cap, steel langets running down from the head,
 * and a massive square steel head across the top: two flat striking faces, iron bands,
 * rivets and a gold band round its middle.
 */
function greatHammer(canvas) {
  const f = frame([14, 83], [50, 6])
  // The haft, thicker than the axe's, up into the head.
  canvas.line(f.at(0), f.at(70), 7, DARK_WOOD)
  pen(canvas, f.at(3, 2), f.at(52, 2), WOOD.light)
  // The iron butt cap and a long leather grip for two hands.
  canvas.polygon(f.points([[-2, 5], [5, 5], [5, -5], [-2, -5]]), IRON)
  canvas.polygon(f.points([[8, 4.5], [32, 4.5], [32, -4.5], [8, -4.5]]), LEATHER)
  for (let t = 10; t < 32; t += 4) pen(canvas, ...f.points([[t, 4], [t + 2, -4]]), LEATHER.shade)
  // Steel langets: strips bolted down the haft below the head, so it can't snap off.
  canvas.polygon(f.points([[40, 4.5], [57, 4.5], [57, -4.5], [40, -4.5]]), DARK_STEEL)
  for (const t of [44, 51]) canvas.ellipse(...f.at(t, 0), 1.4, 1.4, IRON, { edge: false })
  // The head: one big square block of steel across the haft...
  canvas.polygon(f.points([[58, 18], [78, 18], [78, -18], [58, -18]]), STEEL)
  // ...with a flat striking face flaring out at each end, a shade darker, with a lit rim.
  for (const side of [1, -1]) {
    canvas.polygon(f.points([[55, side * 17], [81, side * 17], [81, side * 23], [55, side * 23]]), DARK_STEEL)
    pen(canvas, ...f.points([[57, side * 22], [79, side * 22]]), STEEL.light)
  }
  // A gold band round the middle of the head, and rivets either side of it.
  canvas.polygon(f.points([[58, 3], [78, 3], [78, -3], [58, -3]]), GOLD)
  for (const side of [10, -10]) for (const t of [62, 74]) canvas.ellipse(...f.at(t, side), 1.3, 1.3, IRON, { edge: false })
  // Shine along the lit top edge of the head.
  pen(canvas, ...f.points([[77, 15], [77, 5]]), SHINE)
  pen(canvas, ...f.points([[61, 14], [72, 14]]), STEEL.light)
  sparkle(canvas, 58, 6, 3)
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

// ---------------------------------------------------------------------------
// Enemy weapons (not sold anywhere; drawn beside enemies on the grid)
// ---------------------------------------------------------------------------

const RUST = material('#9a7a64')

/** A notched, rusty old sword with a bone grip. */
function rustySword(canvas) {
  const f = frame([14, 78], [58, 10])
  canvas.ellipse(...f.at(2), 3.5, 3.5, material('#ece6d2'))
  grip(canvas, f, 4, 17, 5, material('#5a3e22'))
  canvas.polygon(f.points([[17, 11], [20, 11], [20, -11], [17, -11]]), DARK_STEEL)
  blade(canvas, f, 20, f.length + 2, 9, RUST)
  // Notches bitten out of the edge.
  for (const t of [34, 48, 60]) canvas.ellipse(...f.at(t, -4.5), 1.6, 1.6, { base: null, light: null, shade: null, edge: null }, { edge: false })
}

/** A long spear: a wooden shaft with iron bands and a leaf-shaped steel head. */
function spear(canvas) {
  const f = frame([10, 82], [62, 4])
  canvas.line(f.at(0), f.at(f.length - 14), 4, WOOD)
  pen(canvas, f.at(2, 1), f.at(f.length - 16, 1), WOOD.light)
  for (const t of [20, 62]) canvas.polygon(f.points([[t, 3], [t + 3, 3], [t + 3, -3], [t, -3]]), IRON)
  canvas.polygon(f.points([[f.length - 16, 0], [f.length - 10, 6], [f.length + 2, 0], [f.length - 10, -6]]), STEEL)
  pen(canvas, f.at(f.length - 13, 1), f.at(f.length - 1, 0.5), SHINE)
  canvas.polygon(f.points([[f.length - 18, 4], [f.length - 15, 4], [f.length - 15, -4], [f.length - 18, -4]]), RED_WRAP)
}

/** A big rough boulder for throwing, with cracks and moss. */
function rock(canvas) {
  canvas.polygon([[14, 56], [10, 40], [20, 26], [38, 22], [56, 30], [62, 48], [52, 64], [28, 68]], material('#8a8f99'))
  canvas.polygon([[22, 34], [34, 28], [44, 32], [34, 38]], material('#a8afbd'), { edge: false })
  pen(canvas, [30, 44], [40, 52], material('#8a8f99').edge)
  pen(canvas, [40, 52], [46, 50], material('#8a8f99').edge)
  canvas.ellipse(20, 58, 6, 3, LEAF, { edge: false })
  sparkle(canvas, 26, 30, 2)
}

/** An ice staff: a pale wooden shaft topped with a jagged ice crystal and snowflakes. */
function iceStaff(canvas) {
  const f = frame([16, 82], [48, 22])
  canvas.line(f.at(0), f.at(f.length), 5, material('#c8b89a'))
  const ice = material('#7dd3fc')
  canvas.polygon([[48, 4], [56, 14], [54, 26], [48, 32], [42, 24], [42, 12]], ice)
  canvas.polygon([[48, 4], [48, 32], [42, 24], [42, 12]], material('#bae6fd'), { edge: false })
  for (const [x, y] of [[36, 8], [62, 22], [58, 4]]) sparkle(canvas, x, y, 2, '#e0f2fe')
}

/** A necromancer's staff: a dark crooked shaft with a skull on top and green ghost-fire. */
function skullStaff(canvas) {
  const f = frame([16, 82], [46, 26])
  canvas.line(f.at(0), f.at(f.length), 5, material('#3a2a3a'))
  canvas.ellipse(48, 16, 12, 12, material('#14532d'), { edge: false, flat: true })
  canvas.ellipse(48, 18, 8, 7, material('#ece6d2'))
  canvas.rect(44, 23, 51, 26, material('#ece6d2'))
  canvas.rect(43, 16, 45, 18, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }, { edge: false })
  canvas.rect(50, 16, 52, 18, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }, { edge: false })
  canvas.dots([[44, 17], [51, 17]], '#4ade80')
  sparkle(canvas, 40, 6, 3, '#86efac')
  sparkle(canvas, 60, 10, 2, '#86efac')
}

/** The boss's dark blade: a black greatsword with a purple edge glow and a red gem. */
function darkBlade(canvas) {
  const f = frame([14, 80], [60, 6])
  canvas.ellipse(...f.at(2), 4, 4, material('#7c3aed'))
  grip(canvas, f, 4, 18, 5, material('#2a2a3a'))
  canvas.polygon(f.points([[18, 16], [22, 13], [22, -13], [18, -16], [20, 0]]), material('#4c1d95'))
  gem(canvas, ...f.at(20, 0), 3, '#e11d48')
  blade(canvas, f, 22, f.length + 4, 12, material('#3a3a4a'))
  pen(canvas, f.at(24, 5), f.at(f.length - 12, 5), '#c084fc')
  sparkle(canvas, ...f.at(f.length - 6, -4).map(Math.round), 3, '#e9d5ff')
}

// --- Golem weapons (stone-club, stone-maul-and-shield) ---

const STONE = material('#8f8574')
const DARK_STONE = material('#62584b')
const MOSS = material('#5f8a3a')
const RUNE_GLOW = '#fbbf24'

/** A few glowing orange cracks along a ruler: each is a short zigzag from one [t, side] to the next. */
function glowingCracks(canvas, f, cracks) {
  for (const crack of cracks) {
    for (let i = 0; i < crack.length - 1; i++) pen(canvas, f.at(...crack[i]), f.at(...crack[i + 1]), RUNE_GLOW)
  }
}

/**
 * A golem's stone club: a rough stone handle bound with a leather strap,
 * widening into a big lumpy boulder head with moss on top and glowing
 * orange cracks (the same glow as a golem's eyes).
 */
function stoneClub(canvas) {
  const f = frame([16, 78], [56, 12])
  canvas.polygon(f.points([[2, 4], [26, 5], [40, 12], [52, 14], [64, 10], [68, 0], [64, -11], [50, -14], [38, -11], [26, -5], [2, -4]]), STONE)
  grip(canvas, f, 3, 20, 9, LEATHER)
  // Darker chipped facets on the shaded side of the head, then moss on its lit side.
  canvas.polygon(f.points([[44, -4], [58, -10], [64, -6], [56, -1]]), DARK_STONE, { edge: false })
  canvas.ellipse(...f.at(56, 10), 5, 2.5, MOSS, { edge: false })
  canvas.ellipse(...f.at(46, 11), 3, 2, MOSS, { edge: false })
  glowingCracks(canvas, f, [[[40, 4], [46, 1], [50, 5], [56, 2]], [[54, -6], [60, -3], [64, -5]]])
  pen(canvas, f.at(28, 4), f.at(60, 11), STONE.light)
}

/**
 * A golem guardian's maul and shield: a long stone-headed maul standing
 * behind a big rough slab of stone used as a shield, with moss on its top
 * edge and a glowing rune carved in its middle.
 */
function stoneMaulAndShield(canvas) {
  const f = frame([40, 82], [64, 8])
  // The maul's shaft (dark wood), then its blocky stone head at the top.
  canvas.line(f.at(0), f.at(f.length - 10), 5, DARK_WOOD)
  const head = frame(f.at(f.length - 6, 12), f.at(f.length - 6, -12))
  canvas.polygon(head.points([[0, 8], [24, 8], [24, -8], [0, -8]]), STONE)
  canvas.polygon(head.points([[14, 8], [24, 8], [24, -8], [14, -8]]), DARK_STONE, { edge: false })
  glowingCracks(canvas, head, [[[4, 3], [9, -1], [12, 4]]])
  // The stone slab shield in front: a rough six-sided slab, moss on top, a glowing rune.
  canvas.polygon([[4, 28], [22, 20], [42, 26], [44, 56], [26, 72], [6, 60]], STONE)
  canvas.polygon([[26, 46], [44, 50], [44, 56], [26, 72]], DARK_STONE, { edge: false })
  canvas.polygon([[6, 28], [22, 21], [38, 26], [28, 29], [16, 27]], MOSS, { edge: false })
  for (const [a, b] of [[[24, 34], [24, 56]], [[17, 42], [31, 42]], [[18, 36], [30, 50]], [[30, 36], [18, 50]]]) pen(canvas, a, b, RUNE_GLOW)
  pen(canvas, [8, 32], [8, 54], STONE.light)
}

const ENEMY_WEAPONS = {
  'rusty-sword': rustySword,
  spear,
  rock,
  'ice-staff': iceStaff,
  'skull-staff': skullStaff,
  'dark-blade': darkBlade,
  'stone-club': stoneClub,
  'stone-maul-and-shield': stoneMaulAndShield,
}

const WEAPONS = {
  'wooden-club': woodenClub,
  dagger,
  'short-sword': shortSword,
  'lance-and-shield': lanceAndShield,
  'hunting-bow': huntingBow,
  'oak-staff': oakStaff,
  'holy-mace': holyMace,
  'great-axe': greatAxe,
  'great-hammer': greatHammer,
  musket,
  mortar,
  'parrying-knife': parryingKnife,
  'throwing-knives': throwingKnives,
  'hand-crossbow': handCrossbow,
}

// --- Small, light weapons (they used to be secondary weapons), drawn smaller than the others ---

/** A parrying knife: a short blade with a wide, hooked guard for catching blows. */
function parryingKnife(canvas) {
  const f = frame([24, 66], [50, 24])
  canvas.ellipse(...f.at(2), 3, 3, GOLD)
  grip(canvas, f, 4, 14, 5, LEATHER)
  // The wide guard, with its tips bent forward to catch a blade.
  canvas.polygon(f.points([[13, 12], [17, 13], [20, 9], [17, 8], [16, 0], [17, -8], [20, -9], [17, -13], [13, -12], [14, 0]]), STEEL)
  blade(canvas, f, 17, f.length + 2, 7)
  sparkle(canvas, ...f.at(f.length - 4, 2).map(Math.round), 2)
}

/** Throwing knives: three small leaf-shaped blades fanned out, with red-wrapped handles. */
function throwingKnives(canvas) {
  const knives = [
    [[22, 66], [40, 26]],
    [[30, 68], [48, 28]],
    [[38, 70], [56, 30]],
  ]
  for (const [from, to] of knives) {
    const f = frame(from, to)
    grip(canvas, f, 0, 12, 4, RED_WRAP)
    canvas.ellipse(...f.at(0), 2.5, 2.5, STEEL)
    blade(canvas, f, 12, f.length + 4, 7)
  }
  sparkle(canvas, 57, 28, 2)
}

/** A hand crossbow: a short wooden stock, a small steel bow across the front and a bolt ready. */
function handCrossbow(canvas) {
  const f = frame([20, 64], [54, 30])
  // The stock, with a curved grip at the back.
  canvas.polygon(f.points([[0, 4], [36, 3], [38, 0], [36, -3], [0, -4], [-2, 0]]), WOOD)
  canvas.polygon(f.points([[2, -3], [10, -3], [8, -12], [3, -12]]), DARK_WOOD)
  // The bow, across the front of the stock.
  const bow = frame(f.at(30, 18), f.at(30, -18))
  canvas.line(bow.at(0), bow.at(bow.length / 2, 5), 3, DARK_STEEL, { edge: false })
  canvas.line(bow.at(bow.length / 2, 5), bow.at(bow.length), 3, DARK_STEEL, { edge: false })
  // The string runs from each bow tip back to the nut, where the bolt sits.
  pen(canvas, f.at(30, 18), f.at(22, 0), STRING)
  pen(canvas, f.at(30, -18), f.at(22, 0), STRING)
  // The bolt along the top, with a steel head.
  canvas.line(f.at(18, 0), f.at(40, 0), 2, OAK, { edge: false })
  canvas.polygon(f.points([[39, 3], [45, 0], [39, -3]]), STEEL)
  sparkle(canvas, ...f.at(44, 2).map(Math.round), 2)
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
mkdirSync(ENEMY_OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(ENEMY_WEAPONS)) writeFileSync(join(ENEMY_OUT_DIR, `${id}.svg`), drawWeapon(draw))
console.log('Drew', Object.keys(WEAPONS).length, 'weapons and', Object.keys(ENEMY_WEAPONS).length, 'enemy weapons at', `${WIDTH} x ${HEIGHT}.`)
