/**
 * Draws the world map's pictures into public/art/map/: the castle (the
 * kingdom), a village, a convoy cart, the port town, the shore strip for the
 * map's left edge, and an icon for each resource (copper, gunpowder, arrows,
 * reverence, magic crystals).
 * Run it with:  node scripts/draw-map-art.mjs
 *
 * It uses the same shaded-shape canvas as the armor and weapons (see
 * scripts/pixel-canvas.mjs): each part is a shape lit from the top left,
 * with a darker edge, and a dark outline goes around the whole picture.
 *
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, SHADOW, tint } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'map')

const STONE = material('#a8afbd')
const DARK_STONE = material('#6e7584')
const ROOF = material('#3a6fd0')
const TEAL_ROOF = material('#14b8a6')
const RED_ROOF = material('#b8483a')
const BROWN_ROOF = material('#8a5a34')
const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const PLASTER = material('#e8dcc0')
const CLOTH = material('#e8e0c8')
const GOLD = material('#e2b848')
const LEAF = material('#4f9a3e')
const IRON = material('#4a505e')
const SHINE = '#ffffff'
const WINDOW_LIGHT = '#fde68a'
const DARK = { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }

/** A small one-colour pennant flag on a pole. */
function flag(canvas, x, y, color) {
  canvas.rect(x, y, x, y + 7, DARK_WOOD, { edge: false })
  canvas.polygon([[x + 1, y], [x + 7, y + 2], [x + 1, y + 4]], material(color))
}

/** A round tower: stone body with window slits and a cone roof. */
function tower(canvas, cx, top, bottom, halfWidth, roof) {
  canvas.rect(cx - halfWidth, top, cx + halfWidth, bottom, STONE)
  canvas.polygon([[cx - halfWidth - 2, top + 1], [cx + halfWidth + 3, top + 1], [cx + 0.5, top - halfWidth * 2.2]], roof)
  canvas.rect(cx, top + 4, cx, top + 7, DARK, { edge: false })
}

/** The kingdom: a walled castle with four towers, a big keep, a gate and flags. 64 x 60. */
function castle() {
  const canvas = new Canvas(64, 60)
  // Back towers and the keep.
  tower(canvas, 14, 18, 40, 5, ROOF)
  tower(canvas, 49, 18, 40, 5, ROOF)
  canvas.rect(22, 14, 41, 40, STONE)
  canvas.polygon([[20, 15], [44, 15], [32, 2]], TEAL_ROOF)
  for (const x of [26, 31, 36]) canvas.rect(x, 22, x + 1, 25, material('#f5c542'), { edge: false, flat: true })
  flag(canvas, 32, 0, '#e2b848')
  // Front wall with battlements and the gate.
  canvas.rect(6, 36, 57, 54, STONE)
  for (let x = 6; x <= 54; x += 6) canvas.rect(x, 33, x + 2, 36, STONE)
  for (const [x0, x1, y] of [[10, 14, 44], [20, 24, 41], [40, 44, 41], [50, 54, 46]]) canvas.rect(x0, y, x1, y, DARK_STONE, { edge: false })
  canvas.polygon([[26, 54], [26, 45], [29, 42], [35, 42], [38, 45], [38, 54]], DARK_WOOD)
  for (let x = 28; x <= 36; x += 2) canvas.rect(x, 44, x, 54, IRON, { edge: false })
  // Front corner towers.
  tower(canvas, 6, 30, 56, 5, TEAL_ROOF)
  tower(canvas, 57, 30, 56, 5, TEAL_ROOF)
  flag(canvas, 6, 14, '#5eead4')
  flag(canvas, 57, 14, '#5eead4')
  canvas.dots([[24, 16], [3, 32]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** A cottage: plaster walls, a pitched roof, a door and a lit window. */
function cottage(canvas, x, y, width, roof) {
  canvas.rect(x, y, x + width, y + 9, PLASTER)
  canvas.polygon([[x - 2, y + 1], [x + width + 3, y + 1], [x + width / 2 + 0.5, y - 7]], roof)
  canvas.rect(x + 2, y + 4, x + 4, y + 9, DARK_WOOD, { edge: false })
  canvas.rect(x + width - 4, y + 3, x + width - 2, y + 5, material(WINDOW_LIGHT), { edge: false, flat: true })
}

/** A village: three cottages, a well and a tree. 44 x 34. */
function village() {
  const canvas = new Canvas(44, 34)
  canvas.ellipse(37, 12, 6, 7, LEAF)
  canvas.rect(36, 18, 38, 24, DARK_WOOD)
  cottage(canvas, 4, 12, 12, RED_ROOF)
  cottage(canvas, 22, 8, 12, BROWN_ROOF)
  cottage(canvas, 14, 22, 12, RED_ROOF)
  canvas.ellipse(35, 28, 4, 2.5, STONE)
  canvas.ellipse(35, 27.5, 2, 1, material('#3a78c8'), { edge: false })
  canvas.dots([[34, 8]], tint(LEAF.base, 0.5))
  canvas.outline()
  return canvas.toSvg()
}

/** A convoy: a covered wooden cart with big wheels, pulled by a horse. 40 x 24. */
function convoy() {
  const canvas = new Canvas(40, 24)
  // Horse.
  canvas.ellipse(32, 13, 5.5, 3.5, material('#8a5a34'))
  canvas.line([35, 11], [38, 6], 3, material('#8a5a34'))
  canvas.ellipse(38, 6, 2.2, 1.6, material('#8a5a34'))
  for (const x of [29, 34]) canvas.rect(x, 16, x + 1, 20, material('#6a4024'), { edge: false })
  canvas.line([26, 14], [29, 13], 1.2, DARK_WOOD, { edge: false })
  // Cart, its cloth cover and the wheels.
  canvas.rect(3, 12, 26, 16, WOOD)
  canvas.ellipse(14.5, 10, 11, 7, CLOTH)
  canvas.rect(3, 10, 26, 12, CLOTH)
  for (const x of [8, 14, 20]) canvas.rect(x, 4, x, 12, tint(CLOTH.base, -0.15), { edge: false })
  for (const x of [8, 21]) {
    canvas.ellipse(x, 18, 4, 4, DARK_WOOD)
    canvas.ellipse(x, 18, 1.4, 1.4, GOLD, { edge: false })
  }
  canvas.dots([[7, 5]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** A small ship moored at the pier, seen from the side: a brown hull, one white sail and a teal flag. */
function mooredShip(canvas) {
  canvas.rect(9, 14, 9, 34, DARK_WOOD, { edge: false })
  canvas.polygon([[4, 18], [15, 18], [16, 30], [3, 30]], CLOTH)
  canvas.rect(3, 30, 16, 30, DARK_WOOD, { edge: false })
  canvas.polygon([[10, 12], [15, 13.5], [10, 15]], TEAL_ROOF)
  canvas.polygon([[0, 33], [19, 33], [16, 39], [3, 39]], WOOD)
  canvas.rect(2, 35, 17, 35, DARK_WOOD, { edge: false })
}

/** The wooden pier the ship ties up at, on posts, with a few crates waiting on it. */
function pier(canvas) {
  for (const x of [14, 20, 26]) canvas.rect(x, 38, x + 1, 43, DARK_WOOD, { edge: false })
  canvas.rect(12, 36, 32, 38, WOOD)
  for (const x of [15, 18, 21, 24, 27, 30]) canvas.rect(x, 36, x, 38, DARK_WOOD, { edge: false })
  canvas.rect(17, 32, 20, 35, material('#a8763f'))
  canvas.rect(21, 33, 23, 35, material('#a8763f'))
}

/** A big warehouse by the water: plank walls, a teal roof and wide double doors. */
function warehouse(canvas) {
  canvas.rect(25, 22, 39, 35, WOOD)
  for (const x of [28, 32, 36]) canvas.rect(x, 23, x, 35, DARK_WOOD, { edge: false })
  canvas.polygon([[23, 23], [42, 23], [32.5, 13]], TEAL_ROOF)
  canvas.rect(30, 28, 34, 35, DARK_WOOD)
}

/** A lighthouse: a tall white tower with red bands, a dark railing and a glowing lamp under a red cap. */
function lighthouse(canvas) {
  canvas.polygon([[46, 44], [55, 44], [54, 11], [47, 11]], PLASTER)
  for (const y of [18, 30]) canvas.rect(47, y, 54, y + 3, RED_ROOF, { edge: false })
  canvas.rect(46, 9, 55, 10, IRON)
  canvas.rect(48, 5, 53, 8, material(WINDOW_LIGHT), { flat: true })
  canvas.polygon([[47, 5], [55, 5], [51, 0]], RED_ROOF)
  canvas.rect(50, 38, 51, 44, DARK_WOOD, { edge: false })
}

/**
 * The port town: a ship moored at a pier, a warehouse, a cottage and a lighthouse. 56 x 46.
 * The ship and the pier are on the left, so the picture sits on the shore with them over the water.
 */
function portTown() {
  const canvas = new Canvas(56, 46)
  lighthouse(canvas)
  warehouse(canvas)
  cottage(canvas, 37, 32, 8, RED_ROOF)
  pier(canvas)
  mooredShip(canvas)
  canvas.dots([[50, 6], [28, 17]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** A small fixed "random" number from 0 to 1 for a pixel, so the sand and waves are the same every run. */
function speckle(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}

/** How far right the water reaches on a row of the shore: it wanders, repeating every 48 rows so the strip tiles. */
function waterEdge(y) {
  return 12 + Math.round(1.5 * Math.sin((2 * Math.PI * y) / 48) + Math.sin((2 * Math.PI * y) / 16))
}

/** The colour of one pixel of the shore strip (null lets the grass show through). */
function shoreColour(x, y) {
  const edge = waterEdge(y)
  const grassEdge = edge + 6 + Math.round(speckle(1, y) * 2)
  if (x < edge - 2) return speckle(x, y) > 0.93 ? '#8cc8e8' : x < 5 ? '#245f8a' : '#2f7fb0'
  if (x < edge) return '#5aa6cf'
  if (x === edge) return '#f4fbff'
  if (x < grassEdge) return speckle(x, y) > 0.8 ? '#cdb077' : '#e0c48a'
  return null
}

/**
 * The shore along the far left of the map: sea on the left, a line of foam, then sand that
 * runs ragged into the grass. 24 x 96, and it repeats from top to bottom, so it can be tiled
 * down the whole left edge of the map.
 */
function shore() {
  const canvas = new Canvas(24, 96)
  for (let y = 0; y < 96; y++) for (let x = 0; x < 24; x++) canvas.set(x, y, shoreColour(x, y))
  return canvas.toSvg()
}

/** A copper coin: an orange-brown disc with a raised rim and a shine. */
function copperIcon(canvas) {
  canvas.ellipse(12, 12, 9, 9, material('#c8743a'))
  canvas.ellipse(12, 12, 6, 6, material('#d88a4a'), { edge: true })
  canvas.rect(11, 8, 12, 15, material('#a85a2a'), { edge: false })
  canvas.dots([[8, 7], [7, 8]], SHINE)
}

/** A gunpowder keg: a wooden barrel with iron hoops and a fuse. */
function gunpowderIcon(canvas) {
  canvas.ellipse(12, 13, 8, 9, WOOD)
  for (const y of [7, 18]) canvas.rect(5, y, 19, y + 1, IRON, { edge: false })
  canvas.rect(11, 3, 12, 6, material('#e8e0c8'), { edge: false })
  canvas.dots([[12, 2], [13, 1]], '#fde68a')
  canvas.dots([[7, 10]], WOOD.light)
}

/** Arrows: three arrows in a bundle, with red fletching. */
function arrowsIcon(canvas) {
  for (const dx of [-3, 0, 3]) {
    canvas.line([6 + dx, 20], [17 + dx, 5], 1.6, WOOD, { edge: false })
    canvas.polygon([[17 + dx, 2], [20 + dx, 6], [15 + dx, 6]], material('#c4cad8'))
    canvas.polygon([[5 + dx, 18], [8 + dx, 20], [5 + dx, 23], [3 + dx, 21]], material('#c84a4a'))
  }
  canvas.rect(9, 11, 15, 13, material('#7a4a2c'))
}

/** Reverence: a glowing white candle with a golden halo. */
function reverenceIcon(canvas) {
  canvas.ellipse(12, 9, 8, 8, material('#fff6c8'), { edge: false, flat: true })
  canvas.rect(9, 10, 14, 21, material('#f4f1e6'))
  canvas.ellipse(11.5, 21, 5, 1.5, GOLD)
  canvas.ellipse(11.5, 6, 1.6, 3, material('#f5a742'), { edge: false })
  canvas.dots([[11, 6], [11, 7]], '#fff8d0')
  canvas.dots([[10, 12]], SHINE)
}

/** A magic crystal: a tall faceted purple gem with a sparkle. */
function crystalIcon(canvas) {
  canvas.polygon([[12, 1], [19, 9], [12, 23], [5, 9]], material('#a855f7'))
  canvas.polygon([[12, 1], [12, 23], [5, 9]], material('#c084fc'))
  canvas.rect(5, 9, 19, 9, material('#7c3aed'), { edge: false })
  canvas.dots([[9, 6], [8, 7], [10, 5]], SHINE)
}

/** Draws one 24 x 24 icon with its outline. */
function icon(draw) {
  const canvas = new Canvas(24, 24)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

const PICTURES = {
  castle: castle(),
  village: village(),
  convoy: convoy(),
  'port-town': portTown(),
  shore: shore(),
  copper: icon(copperIcon),
  gunpowder: icon(gunpowderIcon),
  arrows: icon(arrowsIcon),
  reverence: icon(reverenceIcon),
  crystals: icon(crystalIcon),
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, svg] of Object.entries(PICTURES)) writeFileSync(join(OUT_DIR, `${id}.svg`), svg)
console.log('Drew', Object.keys(PICTURES).length, 'map pictures.')
