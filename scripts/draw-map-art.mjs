/**
 * Draws the world map's pictures into public/art/map/: the castle (the
 * kingdom), a village, a convoy cart, the port town, a bandit camp, the dirt
 * the roads are filled with, the shore strip for the map's left edge, a padlock
 * for locked towns, and an icon for each resource (copper, gunpowder, arrows, reverence, magic crystals, food, medicine).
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
const DARK_LEAF = material('#3a7a30')
const IRON = material('#4a505e')
const SHINE = '#ffffff'
const WINDOW_LIGHT = '#fde68a'
const DARK = { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }
/** A "material" that is one colour all over (no light side or edge), for thin lines like shingle rows. */
const DARK_ONLY = (colour) => ({ base: colour, light: colour, shade: colour, edge: colour })

/** A small one-colour pennant flag on a pole. */
const flag = (canvas, x, y, color) => {
  canvas.rect(x, y, x, y + 7, DARK_WOOD, { edge: false })
  canvas.polygon([[x + 1, y], [x + 7, y + 2], [x + 1, y + 4]], material(color))
}

/** A round tower: stone body with window slits and a cone roof. */
const tower = (canvas, cx, top, bottom, halfWidth, roof) => {
  canvas.rect(cx - halfWidth, top, cx + halfWidth, bottom, STONE)
  canvas.polygon([[cx - halfWidth - 2, top + 1], [cx + halfWidth + 3, top + 1], [cx + 0.5, top - halfWidth * 2.2]], roof)
  canvas.rect(cx, top + 4, cx, top + 7, DARK, { edge: false })
}

/** The kingdom: a walled castle with four towers, a big keep, a gate and flags. 64 x 60. */
const castle = () => {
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

/** A cottage: plaster walls, a pitched roof, a door and a lit window (the port town's little house). */
const cottage = (canvas, x, y, width, roof) => {
  canvas.rect(x, y, x + width, y + 9, PLASTER)
  canvas.polygon([[x - 2, y + 1], [x + width + 3, y + 1], [x + width / 2 + 0.5, y - 7]], roof)
  canvas.rect(x + 2, y + 4, x + 4, y + 9, DARK_WOOD, { edge: false })
  canvas.rect(x + width - 4, y + 3, x + width - 2, y + 5, material(WINDOW_LIGHT), { edge: false, flat: true })
}

/** Rows of darker shingle lines across a pitched roof, so it reads as tiles and not one flat shape. */
const shingleRows = (canvas, x, y, width, roof) => {
  const peak = x + width / 2 + 0.5
  for (let row = y - 4; row <= y - 1; row += 2) {
    // The roof gets wider further down, so each row's line is longer.
    const half = ((row - (y - 7)) / 8) * (width / 2 + 2.5)
    canvas.rect(Math.ceil(peak - half + 1), row, Math.floor(peak + half - 1), row, DARK_ONLY(roof.shade), { edge: false, flat: true })
  }
}

/** A little stone chimney with a puff of grey smoke, standing on a roof. */
const chimney = (canvas, x, y) => {
  canvas.rect(x, y, x + 1, y + 2, DARK_STONE, { edge: false })
  canvas.dots([[x, y - 1], [x + 1, y - 2], [x + 2, y - 2], [x + 2, y - 3]], '#c8ccd4')
}

/**
 * A detailed village cottage: timber-framed plaster walls (dark beams across and down),
 * a tiled roof with shingle rows, a plank door with a knob, and a lit window with a cross
 * in it and a sill. `withChimney` puts a smoking chimney on the roof.
 */
const villageCottage = (canvas, x, y, width, roof, withChimney) => {
  canvas.rect(x, y, x + width, y + 9, PLASTER)
  // Timber frame: a beam under the roof, one along the floor, and posts at the corners.
  for (const beamY of [y + 1, y + 9]) canvas.rect(x, beamY, x + width, beamY, DARK_WOOD, { edge: false })
  for (const postX of [x, x + width]) canvas.rect(postX, y + 1, postX, y + 9, DARK_WOOD, { edge: false })
  canvas.polygon([[x - 2, y + 1], [x + width + 3, y + 1], [x + width / 2 + 0.5, y - 7]], roof)
  shingleRows(canvas, x, y, width, roof)
  // The chimney goes on after the roof, so it stands on the slope instead of hiding under it.
  if (withChimney) chimney(canvas, x + width - 3, y - 6)
  // Plank door with a gold knob.
  canvas.rect(x + 2, y + 4, x + 4, y + 9, WOOD, { edge: false })
  canvas.rect(x + 3, y + 4, x + 3, y + 9, DARK_WOOD, { edge: false })
  canvas.dots([[x + 4, y + 7]], GOLD.base)
  // Window: lit glass with a dark cross (the frame) and a wooden sill under it.
  const windowX = x + width - 5
  canvas.rect(windowX, y + 3, windowX + 2, y + 5, material(WINDOW_LIGHT), { edge: false, flat: true })
  canvas.dots([[windowX + 1, y + 3], [windowX + 1, y + 5], [windowX, y + 4], [windowX + 2, y + 4], [windowX + 1, y + 4]], DARK_WOOD.base)
  canvas.rect(windowX - 1, y + 6, windowX + 3, y + 6, WOOD, { edge: false })
}

/** A leafy tree: a few overlapping leaf clumps on a trunk, with light leaves on top. */
const tree = (canvas, cx, cy, size) => {
  canvas.rect(cx - 1, cy + size - 1, cx + 1, cy + size * 2, DARK_WOOD)
  canvas.ellipse(cx - size * 0.45, cy + size * 0.3, size * 0.7, size * 0.65, DARK_LEAF)
  canvas.ellipse(cx + size * 0.45, cy + size * 0.35, size * 0.7, size * 0.65, DARK_LEAF)
  canvas.ellipse(cx, cy, size * 0.8, size * 0.75, LEAF)
  canvas.dots([[cx - 2, cy - 2], [cx - 1, cy - 3], [cx + 1, cy - 2]], tint(LEAF.base, 0.5))
  canvas.dots([[cx + 2, cy + 2]], '#e35d6a') // An apple.
}

/** The village well: a stone ring with water, two posts holding a little roof, and a bucket on a rope. */
const well = (canvas, cx, cy) => {
  for (const postX of [cx - 4, cx + 4]) canvas.rect(postX, cy - 8, postX, cy, DARK_WOOD, { edge: false })
  canvas.polygon([[cx - 6, cy - 7], [cx + 6, cy - 7], [cx, cy - 11]], BROWN_ROOF)
  canvas.rect(cx - 3, cy - 6, cx + 3, cy - 6, DARK_WOOD, { edge: false })
  canvas.rect(cx, cy - 6, cx, cy - 4, material('#cdb077'), { edge: false })
  canvas.rect(cx - 1, cy - 3, cx + 1, cy - 2, IRON, { edge: false })
  canvas.ellipse(cx, cy + 1, 4.5, 2.5, STONE)
  canvas.ellipse(cx, cy + 0.5, 2.5, 1, material('#3a78c8'), { edge: false })
  canvas.dots([[cx - 2, cy + 2], [cx + 2, cy + 2]], DARK_STONE.base)
}

/** A short picket fence: posts with pointed tops and two rails between them. */
const fence = (canvas, x0, x1, y) => {
  for (let x = x0; x <= x1; x += 2) {
    canvas.rect(x, y, x, y + 4, WOOD, { edge: false })
    canvas.dots([[x, y - 1]], WOOD.light)
  }
  for (const railY of [y + 1, y + 3]) canvas.rect(x0, railY, x1, railY, DARK_WOOD, { edge: false })
}

/** A few small flowers in the grass: a coloured dot on a green stem. */
const flowers = (canvas, spots) => {
  for (const [x, y, colour] of spots) {
    canvas.dots([[x, y + 1]], LEAF.shade)
    canvas.dots([[x, y]], colour)
  }
}

/** A hay bale by a cottage: a round golden bundle with a tie around it. */
const hayBale = (canvas, cx, cy) => {
  canvas.ellipse(cx, cy, 2.5, 2, material('#d8b04a'))
  canvas.rect(cx, cy - 2, cx, cy + 2, material('#9a7a2a'), { edge: false })
}

/**
 * A village: three timber-framed cottages (two with smoking chimneys), a roofed well,
 * an apple tree, a picket fence with flowers behind it, and a hay bale. 44 x 34, the same size as
 * before, so it takes the same space on the map.
 */
const village = () => {
  const canvas = new Canvas(44, 34)
  tree(canvas, 38, 8, 5)
  villageCottage(canvas, 4, 12, 12, RED_ROOF, true)
  villageCottage(canvas, 22, 8, 12, BROWN_ROOF, true)
  hayBale(canvas, 41, 21)
  villageCottage(canvas, 14, 22, 12, RED_ROOF, false)
  well(canvas, 35, 28)
  flowers(canvas, [[3, 25, '#f5c542'], [6, 24, '#e35d6a'], [9, 25, '#c084fc'], [29, 20, '#f5c542']])
  fence(canvas, 1, 11, 27)
  canvas.dots([[25, 3], [9, 7]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** A bandit tent: a red canvas tent with a dark stripe, an open flap showing the dark inside, and guy ropes pegged out. */
const banditTent = (canvas, left, right, top, bottom, cloth) => {
  const middle = (left + right) / 2
  canvas.line([left - 1, bottom], [left - 3, bottom], 1, DARK_WOOD, { edge: false })
  canvas.line([right + 1, bottom], [right + 3, bottom], 1, DARK_WOOD, { edge: false })
  canvas.polygon([[left, bottom], [middle, top], [right, bottom]], cloth)
  canvas.line([middle, top + 2], [left + 2, bottom], 1, DARK_ONLY(cloth.shade), { edge: false })
  canvas.polygon([[middle - 2, bottom], [middle, bottom - 6], [middle + 2, bottom]], DARK)
  canvas.rect(Math.round(middle), top - 2, Math.round(middle), top, DARK_WOOD, { edge: false })
}

/** A campfire: crossed logs with orange and yellow flames and a spark. */
const campfire = (canvas, cx, bottom) => {
  canvas.line([cx - 3, bottom], [cx + 3, bottom - 1], 1.4, DARK_WOOD, { edge: false })
  canvas.line([cx - 3, bottom - 1], [cx + 3, bottom], 1.4, WOOD, { edge: false })
  canvas.polygon([[cx - 2.5, bottom - 1], [cx, bottom - 7], [cx + 2.5, bottom - 1]], material('#f97316'), { edge: false })
  canvas.polygon([[cx - 1.2, bottom - 1], [cx, bottom - 4.5], [cx + 1.2, bottom - 1]], material('#fde047'), { edge: false, flat: true })
  canvas.dots([[cx + 2, bottom - 8]], '#fde68a')
}

/** A row of sharpened wooden stakes (a rough wall), each a post with a pointed light tip. */
const stakes = (canvas, x0, x1, top, bottom) => {
  for (let x = x0; x <= x1; x += 2) {
    canvas.rect(x, top + 1, x, bottom, WOOD, { edge: false })
    canvas.dots([[x, top]], WOOD.light)
  }
  canvas.rect(x0, bottom - 2, x1, bottom - 2, DARK_WOOD, { edge: false })
}

/** The bandits' black flag with a white skull dot, on a tall pole. */
const banditFlag = (canvas, x, top) => {
  canvas.rect(x, top, x, top + 11, DARK_WOOD, { edge: false })
  canvas.rect(x + 1, top, x + 6, top + 4, material('#2a2a33'), { edge: false })
  canvas.dots([[x + 3, top + 1], [x + 4, top + 1], [x + 3, top + 2], [x + 4, top + 2]], '#f4f1e6')
}

/** A loot chest: a wooden box with an iron band and a gold lock. */
const lootChest = (canvas, x, y) => {
  canvas.rect(x, y, x + 5, y + 3, WOOD)
  canvas.rect(x, y + 1, x + 5, y + 1, IRON, { edge: false })
  canvas.dots([[x + 2, y + 2], [x + 3, y + 2]], GOLD.base)
}

/**
 * A bandit camp on a road: a big red tent and a smaller brown one, a campfire, sharpened
 * stakes, a black flag and a chest of stolen loot. 30 x 25: it's drawn at the same size on
 * the map as the old 12 x 10 tent, just with more (smaller) pixels for the extra detail.
 */
const banditCamp = () => {
  const canvas = new Canvas(30, 25)
  banditFlag(canvas, 1, 2)
  stakes(canvas, 0, 6, 15, 22)
  banditTent(canvas, 18, 28, 9, 20, material('#8a5a34'))
  banditTent(canvas, 6, 18, 4, 20, material('#b91c1c'))
  campfire(canvas, 15, 24)
  lootChest(canvas, 21, 20)
  canvas.dots([[11, 8]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/**
 * The dirt for the roads: packed sandy earth with darker specks, small pebbles and a few
 * light grains. 12 x 12 and it tiles, so the map fills each road with it (see Roads in
 * src/ui/map/MapLandmarks.tsx). It has no outline, because it's a ground texture.
 */
const roadDirt = () => {
  const canvas = new Canvas(12, 12)
  for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 12; x++) {
      const grain = speckle(x + 40, y + 40)
      canvas.set(x, y, grain > 0.88 ? '#9a7444' : grain > 0.76 ? '#b8935a' : grain < 0.08 ? '#e6cf9a' : '#c8a46a')
    }
  }
  canvas.dots([[2, 3], [8, 9]], '#7a6a58')
  canvas.dots([[3, 3], [9, 9]], '#5a4e42')
  canvas.dots([[2, 2], [8, 8]], '#a89a86')
  return canvas.toSvg()
}

/** A convoy: a covered wooden cart with big wheels, pulled by a horse. 40 x 24. */
const convoy = () => {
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
const mooredShip = (canvas) => {
  canvas.rect(9, 14, 9, 34, DARK_WOOD, { edge: false })
  canvas.polygon([[4, 18], [15, 18], [16, 30], [3, 30]], CLOTH)
  canvas.rect(3, 30, 16, 30, DARK_WOOD, { edge: false })
  canvas.polygon([[10, 12], [15, 13.5], [10, 15]], TEAL_ROOF)
  canvas.polygon([[0, 33], [19, 33], [16, 39], [3, 39]], WOOD)
  canvas.rect(2, 35, 17, 35, DARK_WOOD, { edge: false })
}

/** The wooden pier the ship ties up at, on posts, with a few crates waiting on it. */
const pier = (canvas) => {
  for (const x of [14, 20, 26]) canvas.rect(x, 38, x + 1, 43, DARK_WOOD, { edge: false })
  canvas.rect(12, 36, 32, 38, WOOD)
  for (const x of [15, 18, 21, 24, 27, 30]) canvas.rect(x, 36, x, 38, DARK_WOOD, { edge: false })
  canvas.rect(17, 32, 20, 35, material('#a8763f'))
  canvas.rect(21, 33, 23, 35, material('#a8763f'))
}

/** A big warehouse by the water: plank walls, a teal roof and wide double doors. */
const warehouse = (canvas) => {
  canvas.rect(25, 22, 39, 35, WOOD)
  for (const x of [28, 32, 36]) canvas.rect(x, 23, x, 35, DARK_WOOD, { edge: false })
  canvas.polygon([[23, 23], [42, 23], [32.5, 13]], TEAL_ROOF)
  canvas.rect(30, 28, 34, 35, DARK_WOOD)
}

/** A lighthouse: a tall white tower with red bands, a dark railing and a glowing lamp under a red cap. */
const lighthouse = (canvas) => {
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
const portTown = () => {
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
const speckle = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n)
}

/** How far right the water reaches on a row of the shore: it wanders, repeating every 48 rows so the strip tiles. */
const waterEdge = (y) => {
  return 12 + Math.round(1.5 * Math.sin((2 * Math.PI * y) / 48) + Math.sin((2 * Math.PI * y) / 16))
}

/** The colour of one pixel of the shore strip (null lets the grass show through). */
const shoreColour = (x, y) => {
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
const shore = () => {
  const canvas = new Canvas(24, 96)
  for (let y = 0; y < 96; y++) for (let x = 0; x < 24; x++) canvas.set(x, y, shoreColour(x, y))
  return canvas.toSvg()
}

/** A copper coin: an orange-brown disc with a raised rim and a shine. */
const copperIcon = (canvas) => {
  canvas.ellipse(12, 12, 9, 9, material('#c8743a'))
  canvas.ellipse(12, 12, 6, 6, material('#d88a4a'), { edge: true })
  canvas.rect(11, 8, 12, 15, material('#a85a2a'), { edge: false })
  canvas.dots([[8, 7], [7, 8]], SHINE)
}

/** A gunpowder keg: a wooden barrel with iron hoops and a fuse. */
const gunpowderIcon = (canvas) => {
  canvas.ellipse(12, 13, 8, 9, WOOD)
  for (const y of [7, 18]) canvas.rect(5, y, 19, y + 1, IRON, { edge: false })
  canvas.rect(11, 3, 12, 6, material('#e8e0c8'), { edge: false })
  canvas.dots([[12, 2], [13, 1]], '#fde68a')
  canvas.dots([[7, 10]], WOOD.light)
}

/** Arrows: three arrows in a bundle, with red fletching. */
const arrowsIcon = (canvas) => {
  for (const dx of [-3, 0, 3]) {
    canvas.line([6 + dx, 20], [17 + dx, 5], 1.6, WOOD, { edge: false })
    canvas.polygon([[17 + dx, 2], [20 + dx, 6], [15 + dx, 6]], material('#c4cad8'))
    canvas.polygon([[5 + dx, 18], [8 + dx, 20], [5 + dx, 23], [3 + dx, 21]], material('#c84a4a'))
  }
  canvas.rect(9, 11, 15, 13, material('#7a4a2c'))
}

/** Reverence: a glowing white candle with a golden halo. */
const reverenceIcon = (canvas) => {
  canvas.ellipse(12, 9, 8, 8, material('#fff6c8'), { edge: false, flat: true })
  canvas.rect(9, 10, 14, 21, material('#f4f1e6'))
  canvas.ellipse(11.5, 21, 5, 1.5, GOLD)
  canvas.ellipse(11.5, 6, 1.6, 3, material('#f5a742'), { edge: false })
  canvas.dots([[11, 6], [11, 7]], '#fff8d0')
  canvas.dots([[10, 12]], SHINE)
}

/** A magic crystal: a tall faceted purple gem with a sparkle. */
const crystalIcon = (canvas) => {
  canvas.polygon([[12, 1], [19, 9], [12, 23], [5, 9]], material('#a855f7'))
  canvas.polygon([[12, 1], [12, 23], [5, 9]], material('#c084fc'))
  canvas.rect(5, 9, 19, 9, material('#7c3aed'), { edge: false })
  canvas.dots([[9, 6], [8, 7], [10, 5]], SHINE)
}

/** Food: a round loaf of bread with three cuts across its crust and a wheat ear beside it. */
const foodIcon = (canvas) => {
  canvas.line([20, 1], [16, 13], 1.2, material('#a87a2a'), { edge: false })
  for (const [x, y] of [[18, 3], [21, 4], [17, 6], [20, 7], [16, 9], [19, 10]]) canvas.ellipse(x, y, 1.5, 1.2, material('#f0c850'), { edge: false })
  canvas.ellipse(11, 15, 9, 6, material('#c8843a'))
  canvas.ellipse(11, 13, 7, 3.5, material('#dc9a4a'), { edge: false })
  for (const x of [7, 11, 15]) canvas.line([x - 1, 16], [x + 1, 11], 1.4, material('#f4dca0'), { edge: false })
  canvas.dots([[6, 11], [7, 10]], '#f8e0b0')
}

/** Medicine: a squat glass jar of green tonic with a cork and a white label with a red cross. */
const medicineIcon = (canvas) => {
  canvas.rect(9, 2, 14, 5, material('#b07a48'))
  canvas.rect(8, 5, 15, 7, material('#9fb8c8'), { edge: false })
  canvas.ellipse(11.5, 15, 8, 8, material('#3fae62'))
  canvas.rect(6, 12, 17, 18, material('#f2efe6'), { edge: false })
  canvas.rect(11, 13, 12, 17, material('#d23c3c'), { edge: false, flat: true })
  canvas.rect(9, 14, 14, 15, material('#d23c3c'), { edge: false, flat: true })
  canvas.dots([[6, 9], [5, 10]], SHINE)
}

/**
 * A padlock for a locked town on the map (see VillageOnMap.tsx): an iron shackle over
 * a gold body with a dark keyhole. 14 x 16.
 */
const padlock = () => {
  const canvas = new Canvas(14, 16)
  // The shackle: two iron posts joined by a bar across the top.
  canvas.rect(3, 1, 4, 7, IRON)
  canvas.rect(9, 1, 10, 7, IRON)
  canvas.rect(3, 1, 10, 2, IRON)
  // The body and its keyhole.
  canvas.rect(1, 7, 12, 14, GOLD)
  canvas.dots([[6, 9], [7, 9], [6, 10], [7, 10], [6, 11], [7, 11], [6, 12], [7, 12]], '#3a2a10')
  canvas.dots([[2, 8], [3, 8]], SHINE)
  canvas.outline()
  return canvas.toSvg()
}

/** Draws one 24 x 24 icon with its outline. */
const icon = (draw) => {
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
  'bandit-camp': banditCamp(),
  'road-dirt': roadDirt(),
  shore: shore(),
  padlock: padlock(),
  copper: icon(copperIcon),
  gunpowder: icon(gunpowderIcon),
  arrows: icon(arrowsIcon),
  reverence: icon(reverenceIcon),
  crystals: icon(crystalIcon),
  food: icon(foodIcon),
  medicine: icon(medicineIcon),
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, svg] of Object.entries(PICTURES)) writeFileSync(join(OUT_DIR, `${id}.svg`), svg)
console.log('Drew', Object.keys(PICTURES).length, 'map pictures.')
