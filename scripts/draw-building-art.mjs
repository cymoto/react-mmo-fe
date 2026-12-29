/**
 * Draws the village buildings' pictures for the village panel's cards, into
 * public/art/buildings/: the hospital and the community center (the other
 * buildings have no picture yet). Each is 40 x 36 pixels.
 * Run it with:  node scripts/draw-building-art.mjs
 *
 * It uses the same shaded-shape canvas as the world map's pictures (see
 * scripts/pixel-canvas.mjs and scripts/draw-map-art.mjs): each part is a shape
 * lit from the top left, with a darker edge, and a dark outline goes around
 * the whole picture.
 *
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, SHADOW } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'buildings')

// The same colours as the map's cottages, so the buildings look like they belong in the villages.
const PLASTER = material('#e8dcc0')
const WHITE_PLASTER = material('#f2efe6')
const STONE = material('#a8afbd')
const TEAL_ROOF = material('#14b8a6')
const BROWN_ROOF = material('#8a5a34')
const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const LEAF = material('#4f9a3e')
const CROSS_RED = material('#d0453a')
const BELL = material('#e2b848')
const WINDOW_LIGHT = material('#fde68a')
const SHINE = '#ffffff'
const DARK = { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }

/** A lit window, 5 wide and 4 tall: a wooden frame round warm light, split down the middle. */
const window = (canvas, x, y) => {
  canvas.rect(x, y, x + 4, y + 3, DARK_WOOD, { edge: false, flat: true })
  canvas.rect(x + 1, y + 1, x + 3, y + 2, WINDOW_LIGHT, { edge: false, flat: true })
  canvas.dots([[x + 2, y + 1], [x + 2, y + 2]], DARK_WOOD.base)
}

/** A round bush beside a building. */
const bush = (canvas, cx, cy) => {
  canvas.ellipse(cx, cy, 4, 3, LEAF)
}

/**
 * The hospital: a long white two-storey house with a teal roof, rows of lit
 * windows, a big red cross over the door and a little cross on the roof.
 */
const hospital = () => {
  const canvas = new Canvas(40, 36)
  // The roof and its chimney.
  canvas.rect(29, 4, 31, 10, STONE)
  canvas.polygon([[1, 13], [39, 13], [33, 4], [7, 4]], TEAL_ROOF)
  // The walls, with a stone step along the bottom.
  canvas.rect(3, 13, 36, 32, WHITE_PLASTER)
  canvas.rect(3, 32, 36, 33, STONE, { edge: false })
  // Two rows of windows, leaving the middle for the cross and the door.
  for (const x of [4, 10, 25, 31]) {
    window(canvas, x, 16)
    window(canvas, x, 24)
  }
  // The red cross sign over the door.
  canvas.rect(18, 15, 21, 22, CROSS_RED, { edge: false })
  canvas.rect(16, 17, 23, 20, CROSS_RED, { edge: false })
  // The double door.
  canvas.rect(17, 25, 22, 32, DARK_WOOD)
  canvas.rect(19, 25, 20, 32, DARK, { edge: false })
  // A small cross on the roof's peak.
  canvas.rect(19, 0, 20, 4, CROSS_RED, { edge: false })
  canvas.rect(18, 1, 21, 2, CROSS_RED, { edge: false })
  bush(canvas, 3, 32)
  canvas.dots([[8, 5], [4, 14]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** A string of little coloured flags hung between two points (the bunting for a festival). */
const bunting = (canvas, x0, x1, y) => {
  const colors = ['#e2b848', '#14b8a6', '#d0453a', '#5eead4']
  canvas.rect(x0, y, x1, y, DARK_WOOD, { edge: false })
  for (let x = x0 + 1, i = 0; x + 2 <= x1; x += 4, i++) {
    canvas.polygon([[x, y + 1], [x + 3, y + 1], [x + 1.5, y + 4]], material(colors[i % colors.length]), { edge: false })
  }
}

/**
 * The community center: a wide wooden hall with a brown roof, a bell tower
 * on top, big open double doors, lit windows and festival bunting along the front.
 */
const communityCenter = () => {
  const canvas = new Canvas(40, 36)
  // The bell tower: a little roofed box with a gold bell inside.
  canvas.rect(16, 3, 23, 10, PLASTER)
  canvas.polygon([[14, 4], [26, 4], [20, 0]], TEAL_ROOF)
  canvas.ellipse(19.5, 7.5, 2, 2, BELL)
  // The hall's wide roof and its timber walls.
  canvas.polygon([[0, 17], [40, 17], [34, 9], [6, 9]], BROWN_ROOF)
  canvas.rect(2, 17, 37, 32, PLASTER)
  for (const x of [2, 13, 26, 37]) canvas.rect(x, 17, x, 32, WOOD, { edge: false })
  canvas.rect(2, 32, 37, 33, STONE, { edge: false })
  // Lit windows either side, and the open double doors in the middle (warm light inside).
  for (const x of [5, 30]) window(canvas, x, 23)
  canvas.rect(15, 22, 24, 32, DARK_WOOD)
  canvas.rect(17, 24, 22, 32, WINDOW_LIGHT, { edge: false, flat: true })
  // Bunting along the front, under the roof.
  bunting(canvas, 3, 36, 18)
  bush(canvas, 37, 32)
  canvas.dots([[8, 10], [17, 4]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** Every picture, by its file name. */
const PICTURES = {
  hospital: hospital(),
  'community-center': communityCenter(),
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, svg] of Object.entries(PICTURES)) writeFileSync(join(OUT_DIR, `${id}.svg`), svg)
console.log(`Drew ${Object.keys(PICTURES).length} building pictures into ${OUT_DIR}`)
