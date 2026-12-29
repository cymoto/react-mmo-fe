/**
 * Draws the village buildings' pictures for the village panel's cards, into
 * public/art/buildings/: one for every kind of building (copper mine, alchemist,
 * fletcher, mage outpost, temple, garrison, stable, hospital, community center,
 * farm and apothecary). Each is 40 x 36 pixels.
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
const DARK_STONE = material('#6e7584')
const ROCK = material('#857a6c')
const COPPER = material('#c8743a')
const IRON = material('#4a505e')
const PURPLE_ROOF = material('#6d4a9a')
const GREEN_ROOF = material('#3f8f5a')
const RED_BARN = material('#a8433a')
const BARN_ROOF = material('#5e4a3e')
const HAY = material('#d9b44a')
const SOIL = material('#6b4a2e')
const WHEAT = material('#e6c35a')
const SPROUT = material('#6cc04a')
const CRYSTAL = material('#5eead4')
const MAGIC_GLOW = material('#b9a2f0')
const POTION_GREEN = material('#5fd07a')
const POTION_RED = material('#e0605a')
const TARGET_WHITE = material('#f2efe6')
const WATER = material('#5eb8e0')
const SMOKE = material('#c9cdd6')
const FLAG_TEAL = material('#14b8a6')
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


/** A wooden door from (x0, y0) to (x1, y1), with a little brass knob. */
const door = (canvas, x0, y0, x1, y1) => {
  canvas.rect(x0, y0, x1, y1, DARK_WOOD)
  canvas.dots([[x1 - 1, Math.round((y0 + y1) / 2)]], BELL.base)
}

/** A wooden barrel 6 wide and 7 tall, with two iron bands round it. */
const barrel = (canvas, x, y) => {
  canvas.rect(x, y, x + 5, y + 6, WOOD)
  canvas.rect(x, y + 1, x + 5, y + 1, IRON, { edge: false, flat: true })
  canvas.rect(x, y + 5, x + 5, y + 5, IRON, { edge: false, flat: true })
}

/** Little puffs of smoke drifting up and to the right from a chimney top at (x, y). */
const smoke = (canvas, x, y) => {
  canvas.ellipse(x + 4, y - 1, 1.6, 1.3, SMOKE, { edge: false })
  canvas.ellipse(x + 7, y - 3, 2, 1.5, SMOKE, { edge: false })
}

/**
 * The copper mine: a tunnel dug into a rocky hill, held up by a timber frame
 * with a lantern on it. Copper ore glints in the rock, and a mine cart full of
 * ore sits on the rails outside.
 */
const copperMine = () => {
  const canvas = new Canvas(40, 36)
  // The hill, with copper veins in its rock.
  canvas.polygon([[0, 33], [40, 33], [37, 17], [28, 7], [13, 6], [3, 15]], ROCK)
  for (const [x, y] of [[6, 20], [31, 14], [35, 22], [20, 10]]) canvas.ellipse(x, y, 1.6, 1.2, COPPER, { edge: false })
  // The dark tunnel and its timber frame.
  canvas.rect(9, 18, 22, 32, DARK, { edge: false })
  canvas.rect(8, 17, 9, 32, WOOD)
  canvas.rect(22, 17, 23, 32, WOOD)
  canvas.rect(6, 15, 25, 17, DARK_WOOD)
  // A lantern hanging from the beam.
  canvas.rect(15, 18, 16, 19, WINDOW_LIGHT, { edge: false, flat: true })
  // The rails coming out of the tunnel.
  canvas.rect(10, 32, 37, 32, IRON, { edge: false, flat: true })
  for (const x of [11, 15, 19, 27, 31, 35]) canvas.rect(x, 33, x + 1, 33, DARK_WOOD, { edge: false, flat: true })
  // The mine cart, heaped with copper ore, on its two wheels.
  canvas.ellipse(32, 22.5, 5, 3, COPPER)
  canvas.polygon([[25, 23], [39, 23], [37, 30], [27, 30]], IRON)
  canvas.ellipse(29, 31, 1.5, 1.5, DARK)
  canvas.ellipse(35, 31, 1.5, 1.5, DARK)
  canvas.dots([[16, 7], [30, 20], [5, 16]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The alchemist's shop (it makes gunpowder): a cottage with a purple roof, a
 * smoking chimney, a sign with a bubbling green flask, and barrels of
 * gunpowder stacked by the wall.
 */
const alchemist = () => {
  const canvas = new Canvas(40, 36)
  // The chimney and its smoke, then the roof.
  canvas.rect(22, 4, 24, 10, STONE)
  smoke(canvas, 22, 4)
  canvas.polygon([[1, 16], [33, 16], [27, 6], [7, 6]], PURPLE_ROOF)
  // The walls on a stone step.
  canvas.rect(3, 16, 30, 32, PLASTER)
  canvas.rect(3, 32, 30, 33, STONE, { edge: false })
  window(canvas, 6, 21)
  door(canvas, 18, 23, 23, 32)
  // The sign over the door: a board with a round green flask on it.
  canvas.rect(16, 17, 25, 21, DARK_WOOD)
  canvas.ellipse(20.5, 19.5, 1.8, 1.4, POTION_GREEN, { edge: false })
  canvas.rect(20, 17, 21, 18, TARGET_WHITE, { edge: false, flat: true })
  window(canvas, 6, 27)
  // Gunpowder barrels: two on the ground and one on top.
  barrel(canvas, 30, 26)
  barrel(canvas, 34, 26)
  barrel(canvas, 32, 19)
  canvas.dots([[9, 7], [4, 17]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** An arrow lying from one point to another: a wooden shaft, an iron head and a white feather. */
const arrow = (canvas, [x0, y0], [x1, y1]) => {
  canvas.line([x0, y0], [x1, y1], 1.5, WOOD, { edge: false })
  canvas.dots([[x0, y0], [x0 - 1, y0]], TARGET_WHITE.base)
  canvas.dots([[x1, y1]], IRON.base)
}

/**
 * The fletcher's workshop (it makes arrows): a timber-framed house with a
 * brown roof, a barrel full of arrows by the door, and a straw archery target
 * on a stand with an arrow stuck in it.
 */
const fletcher = () => {
  const canvas = new Canvas(40, 36)
  canvas.polygon([[0, 17], [29, 17], [23, 7], [6, 7]], BROWN_ROOF)
  canvas.rect(2, 17, 26, 32, PLASTER)
  for (const x of [2, 14, 26]) canvas.rect(x, 17, x, 32, WOOD, { edge: false })
  canvas.rect(2, 32, 26, 33, STONE, { edge: false })
  window(canvas, 5, 22)
  door(canvas, 17, 23, 22, 32)
  // A bundle of arrows standing in a barrel by the door.
  for (const x of [7, 9, 11]) canvas.rect(x, 25, x, 28, WOOD, { edge: false, flat: true })
  canvas.dots([[7, 24], [9, 24], [11, 24], [8, 25], [10, 25]], TARGET_WHITE.base)
  barrel(canvas, 6, 27)
  // The target on its stand: straw rings round a red middle, with an arrow in it.
  canvas.line([33, 25], [31, 33], 1.5, DARK_WOOD)
  canvas.line([37, 25], [39, 33], 1.5, DARK_WOOD)
  canvas.ellipse(34.5, 21, 4.5, 4.5, HAY)
  canvas.ellipse(34.5, 21, 2.8, 2.8, TARGET_WHITE, { edge: false })
  canvas.ellipse(34.5, 21, 1.3, 1.3, CROSS_RED, { edge: false })
  arrow(canvas, [30, 16], [34, 21])
  canvas.dots([[8, 8], [30, 16]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The mage outpost (it makes magic crystals): a round stone tower with a tall
 * purple roof and a glowing teal crystal floating over its peak, magic light
 * in its windows, and a little stone hut at its foot.
 */
const mageOutpost = () => {
  const canvas = new Canvas(40, 36)
  // The floating crystal, with sparkles round it.
  canvas.polygon([[20, 0], [23, 3], [20, 7], [17, 3]], CRYSTAL)
  canvas.dots([[14, 2], [26, 5], [12, 8]], CRYSTAL.light)
  // The tower's pointed roof and its stone body.
  canvas.polygon([[11, 16], [29, 16], [20, 7]], PURPLE_ROOF)
  canvas.rect(13, 16, 26, 32, STONE)
  canvas.rect(12, 15, 27, 16, DARK_STONE, { edge: false })
  // Arched windows glowing with magic, and an arched door.
  for (const x of [15, 22]) {
    canvas.rect(x, 19, x + 2, 22, MAGIC_GLOW, { edge: false, flat: true })
    canvas.dots([[x + 1, 18]], MAGIC_GLOW.base)
  }
  canvas.ellipse(19.5, 26, 2.5, 2.5, DARK_WOOD)
  canvas.rect(17, 26, 22, 32, DARK_WOOD)
  // The little hut beside it, with a teal roof.
  canvas.polygon([[2, 24], [14, 24], [8, 19]], TEAL_ROOF)
  canvas.rect(3, 24, 12, 32, STONE)
  canvas.rect(6, 27, 8, 29, MAGIC_GLOW, { edge: false, flat: true })
  canvas.rect(2, 32, 27, 33, DARK_STONE, { edge: false })
  // A few loose crystals glinting on the ground.
  canvas.polygon([[29, 33], [31, 25], [33, 33]], CRYSTAL, { edge: false })
  canvas.polygon([[33, 33], [35, 28], [37, 33]], CRYSTAL, { edge: false })
  canvas.dots([[15, 12], [14, 17], [30, 28]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The temple (it makes reverence): white stone columns under a teal-edged
 * gable with a gold sun in it, warm light through the doorway, on wide steps.
 */
const temple = () => {
  const canvas = new Canvas(40, 36)
  // The gable: a teal roof edge round a white triangle with the gold sun.
  canvas.polygon([[0, 15], [40, 15], [20, 3]], TEAL_ROOF)
  canvas.polygon([[5, 14], [35, 14], [20, 6]], WHITE_PLASTER, { edge: false })
  canvas.ellipse(20, 10.5, 2.5, 2.5, BELL)
  // The beam across the columns, and the shadowy hall behind them.
  canvas.rect(2, 15, 37, 16, STONE)
  canvas.rect(4, 17, 35, 28, DARK_STONE, { edge: false })
  canvas.rect(17, 20, 22, 28, WINDOW_LIGHT, { edge: false, flat: true })
  // The columns, each with a wider top and foot.
  for (const x of [4, 10, 25, 31]) {
    canvas.rect(x + 1, 17, x + 3, 28, WHITE_PLASTER)
    canvas.rect(x, 17, x + 4, 17, WHITE_PLASTER, { edge: false })
    canvas.rect(x, 28, x + 4, 28, WHITE_PLASTER, { edge: false })
  }
  // Two wide steps.
  canvas.rect(2, 29, 37, 30, STONE)
  canvas.rect(0, 31, 39, 33, STONE)
  canvas.dots([[9, 12], [19, 9]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The garrison: a small stone fort with two towers, battlements along the
 * top, arrow slits, a barred wooden gate, and a teal flag on the right tower.
 */
const garrison = () => {
  const canvas = new Canvas(40, 36)
  // The flag on its pole.
  canvas.rect(33, 0, 33, 8, DARK_WOOD, { edge: false })
  canvas.polygon([[34, 0], [40, 2], [34, 4]], FLAG_TEAL)
  // The wall between the towers, then the two towers, each with battlements.
  canvas.rect(10, 15, 29, 32, STONE)
  for (const x of [11, 16, 21, 26]) canvas.rect(x, 12, x + 2, 14, STONE)
  for (const left of [2, 28]) {
    canvas.rect(left, 9, left + 9, 32, STONE)
    for (const x of [left, left + 4, left + 8]) canvas.rect(x, 6, x + 1, 8, STONE)
    canvas.rect(left + 4, 13, left + 5, 17, DARK, { edge: false })
  }
  // The gate: dark wood under a stone arch, with iron bars across it.
  canvas.ellipse(19.5, 22, 4.5, 3, DARK_WOOD)
  canvas.rect(15, 22, 24, 32, DARK_WOOD)
  for (const y of [24, 28]) canvas.rect(15, y, 24, y, IRON, { edge: false, flat: true })
  canvas.rect(19, 20, 20, 32, DARK, { edge: false })
  canvas.rect(0, 32, 39, 33, DARK_STONE, { edge: false })
  canvas.dots([[3, 10], [11, 16]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The stable (it speeds up convoys): a red barn with a dark roof, white trim,
 * a big X-braced door, a hayloft full of hay, a hay bale and a water trough.
 */
const stable = () => {
  const canvas = new Canvas(40, 36)
  // The barn's roof (steeper at the bottom, like a real barn) and its red walls.
  canvas.polygon([[0, 17], [40, 17], [36, 10], [29, 4], [11, 4], [4, 10]], BARN_ROOF)
  canvas.rect(3, 17, 36, 32, RED_BARN)
  // The hayloft window, stuffed with hay.
  canvas.rect(16, 7, 23, 13, TARGET_WHITE)
  canvas.rect(17, 8, 22, 12, HAY, { edge: false })
  // The big door with its white X brace.
  canvas.rect(13, 20, 26, 32, DARK_WOOD)
  canvas.line([14, 21], [25, 32], 1, TARGET_WHITE, { edge: false })
  canvas.line([25, 21], [14, 32], 1, TARGET_WHITE, { edge: false })
  canvas.rect(13, 20, 26, 20, TARGET_WHITE, { edge: false })
  // A horseshoe over the door, for luck.
  canvas.dots([[18, 18], [18, 17], [19, 16], [20, 16], [21, 17], [21, 18]], BELL.base)
  window(canvas, 5, 22)
  window(canvas, 30, 22)
  // A water trough on the left and a hay bale on the right.
  canvas.rect(1, 28, 10, 32, WOOD)
  canvas.rect(2, 28, 9, 28, WATER, { edge: false, flat: true })
  canvas.rect(30, 27, 38, 32, HAY)
  canvas.rect(30, 29, 38, 29, material(HAY.shade), { edge: false, flat: true })
  canvas.dots([[12, 5], [4, 18]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The farm (it makes food): a little farmhouse with a straw roof, a windmill
 * beside it, and rows of golden wheat and green crops in front.
 */
const farm = () => {
  const canvas = new Canvas(40, 36)
  // The windmill: a white tower with a brown cap and four sails.
  canvas.polygon([[3, 28], [13, 28], [11, 11], [5, 11]], WHITE_PLASTER)
  canvas.polygon([[4, 11], [12, 11], [8, 7]], BROWN_ROOF)
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) canvas.line([8, 10], [8 + dx * 6, 10 + dy * 6], 2, WOOD)
  canvas.ellipse(8, 10, 1.2, 1.2, DARK_WOOD, { edge: false })
  canvas.rect(7, 22, 9, 27, DARK_WOOD)
  // The farmhouse with its straw roof.
  canvas.polygon([[15, 17], [39, 17], [34, 8], [20, 8]], HAY)
  canvas.rect(17, 17, 37, 27, PLASTER)
  window(canvas, 20, 20)
  door(canvas, 29, 20, 33, 27)
  // The field: rows of wheat and green crops in brown soil.
  canvas.rect(0, 28, 39, 35, SOIL)
  for (const y of [29, 33]) {
    for (let x = 1; x < 39; x += 2) canvas.rect(x, y - 1, x, y, WHEAT, { edge: false, flat: true })
  }
  for (let x = 2; x < 39; x += 3) canvas.dots([[x, 31], [x + 1, 31]], SPROUT.base)
  canvas.dots([[22, 9], [6, 12]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The apothecary (it makes medicine): a timber-framed shop with a green roof,
 * a big shop window lined with coloured bottles, a hanging mortar-and-pestle
 * sign, bundles of herbs drying under the eaves and herb pots by the door.
 */
const apothecary = () => {
  const canvas = new Canvas(40, 36)
  canvas.rect(8, 3, 10, 10, STONE)
  canvas.polygon([[1, 16], [39, 16], [33, 6], [7, 6]], GREEN_ROOF)
  canvas.rect(3, 16, 36, 32, PLASTER)
  for (const x of [3, 20, 36]) canvas.rect(x, 16, x, 32, WOOD, { edge: false })
  canvas.rect(3, 32, 36, 33, STONE, { edge: false })
  // Herbs drying under the eaves.
  for (const x of [6, 11, 25, 31]) canvas.rect(x, 17, x + 1, 18, LEAF, { edge: false })
  // The big shop window, with shelves of red, green and teal bottles.
  canvas.rect(5, 21, 17, 29, DARK_WOOD)
  canvas.rect(6, 22, 16, 28, WINDOW_LIGHT, { edge: false, flat: true })
  canvas.rect(6, 25, 16, 25, DARK_WOOD, { edge: false, flat: true })
  const bottles = [POTION_RED, POTION_GREEN, CRYSTAL, POTION_RED, POTION_GREEN]
  bottles.forEach((mat, i) => {
    canvas.rect(7 + i * 2, 23, 7 + i * 2, 24, mat, { edge: false, flat: true })
    canvas.rect(8 + i * 2 - 1, 26, 8 + i * 2 - 1, 27, bottles[(i + 2) % bottles.length], { edge: false, flat: true })
  })
  door(canvas, 25, 22, 30, 32)
  // The hanging sign: a stone mortar with a pestle in it.
  canvas.rect(33, 17, 33, 19, DARK_WOOD, { edge: false })
  canvas.line([33, 20], [36, 23], 1, WOOD, { edge: false })
  canvas.ellipse(33, 23.5, 2.5, 1.8, STONE)
  // Herb pots by the door.
  for (const x of [21, 32]) {
    canvas.rect(x, 30, x + 2, 32, COPPER)
    canvas.ellipse(x + 1, 29, 2, 1.5, LEAF)
  }
  canvas.dots([[9, 7], [4, 17]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** Every picture, by its file name. */
const PICTURES = {
  'copper-mine': copperMine(),
  alchemist: alchemist(),
  fletcher: fletcher(),
  'mage-outpost': mageOutpost(),
  temple: temple(),
  garrison: garrison(),
  stable: stable(),
  hospital: hospital(),
  'community-center': communityCenter(),
  farm: farm(),
  apothecary: apothecary(),
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, svg] of Object.entries(PICTURES)) writeFileSync(join(OUT_DIR, `${id}.svg`), svg)
console.log(`Drew ${Object.keys(PICTURES).length} building pictures into ${OUT_DIR}`)
