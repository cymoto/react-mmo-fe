/**
 * Draws a simple pixel-art scene for each screen into
 * public/art/backgrounds/<id>.svg (the id is the screen's name in lower case
 * with dashes, like "magic-academy"). The game shows it behind that screen's
 * panel, dimmed so the text stays easy to read.
 * Run it with:  node scripts/draw-screen-backgrounds.mjs
 *
 * Each scene is 96 x 54 pixels (16:9) and gets stretched to fill the panel
 * with hard pixel edges. A hand-drawn PNG at public/art/backgrounds/custom/<id>.png
 * wins over the drawn one (see public/art/backgrounds/README.md).
 *
 * It uses the same shaded-shape canvas as the other pictures (scripts/pixel-canvas.mjs),
 * without the dark outline, since a scene isn't a single object.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'backgrounds')
const WIDTH = 96
const HEIGHT = 54
/** Where the wall meets the floor in the indoor scenes. */
const FLOOR_Y = 40

const flat = { edge: false, flat: true }
const plain = { edge: false }

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** A wall of stone blocks, each row offset from the one above like real brickwork. */
function stoneWall(c, color = '#5a6070') {
  c.rect(0, 0, WIDTH - 1, FLOOR_Y - 1, material(color), flat)
  const joint = material(shade(color, -0.25))
  for (let y = 0; y < FLOOR_Y; y += 6) {
    c.rect(0, y, WIDTH - 1, y, joint, flat)
    const offset = (y / 6) % 2 === 0 ? 0 : 6
    for (let x = offset; x < WIDTH; x += 12) c.rect(x, y, x, y + 5, joint, flat)
  }
}

/** A wall of wooden planks, standing up side by side. */
function plankWall(c, color = '#6a4024') {
  c.rect(0, 0, WIDTH - 1, FLOOR_Y - 1, material(color), flat)
  for (let x = 0; x < WIDTH; x += 8) c.rect(x, 0, x, FLOOR_Y - 1, material(shade(color, -0.3)), flat)
}

/** A floor of boards running across. */
function woodFloor(c, color = '#4a2e1a') {
  c.rect(0, FLOOR_Y, WIDTH - 1, HEIGHT - 1, material(color), flat)
  for (let y = FLOOR_Y + 3; y < HEIGHT; y += 4) c.rect(0, y, WIDTH - 1, y, material(shade(color, -0.3)), flat)
}

/** A floor of square stone tiles. */
function stoneFloor(c, color = '#3e4350') {
  c.rect(0, FLOOR_Y, WIDTH - 1, HEIGHT - 1, material(color), flat)
  const joint = material(shade(color, -0.3))
  for (let y = FLOOR_Y + 4; y < HEIGHT; y += 5) c.rect(0, y, WIDTH - 1, y, joint, flat)
  for (let x = 0; x < WIDTH; x += 10) c.rect(x, FLOOR_Y, x, HEIGHT - 1, joint, flat)
}

/** A banner hanging from the top of the wall, with a pointed bottom. */
function banner(c, x, color) {
  c.rect(x - 1, 2, x + 8, 2, material('#6a4024'), flat)
  c.polygon([[x, 3], [x + 8, 3], [x + 8, 17], [x + 4, 21], [x, 17]], material(color))
  c.rect(x + 3, 7, x + 4, 12, material('#e2b848'), flat)
}

/** A small wall torch: a bracket and a flickering flame with a glow around it. */
function torch(c, x, y) {
  c.ellipse(x, y - 2, 5, 5, material('#5a4a3a'), flat)
  c.rect(x, y, x, y + 4, material('#3a2a1a'), flat)
  c.ellipse(x, y - 2, 1.5, 2.5, material('#f59e0b'), flat)
  c.dots([[x, y - 2]], '#fde68a')
}

/** A bookshelf full of books in many colours. */
function bookshelf(c, x0, y0, x1, y1) {
  c.rect(x0, y0, x1, y1, material('#5a3a20'), flat)
  const colors = ['#b8483a', '#3a6fd0', '#4f9a3e', '#e2b848', '#7c3aed', '#c8743a']
  for (let shelf = y0 + 2; shelf + 6 <= y1; shelf += 8) {
    for (let x = x0 + 1, i = shelf; x < x1; x += 2, i++) c.rect(x, shelf, x, shelf + 5, material(colors[i % colors.length]), flat)
    c.rect(x0, shelf + 6, x1, shelf + 6, material('#3a2410'), flat)
  }
}

/** A barrel lying on its side or standing: here standing, with two iron hoops. */
function barrel(c, x, y) {
  c.ellipse(x, y, 5, 6, material('#8a5a2b'))
  for (const dy of [-3, 3]) c.rect(x - 5, y + dy, x + 5, y + dy, material('#4a505e'), flat)
}

/** A colour a little lighter (amount > 0) or darker (amount < 0). */
function shade(hex, amount) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const moved = channels.map((v) => Math.max(0, Math.min(255, Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount)))))
  return `#${moved.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

// ---------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------

/** Home: the castle's great hall, with banners, torches and a fireplace. */
function home(c) {
  stoneWall(c)
  stoneFloor(c)
  banner(c, 12, '#14b8a6')
  banner(c, 76, '#14b8a6')
  torch(c, 30, 14)
  torch(c, 66, 14)
  // The fireplace in the middle.
  c.rect(38, 18, 57, 39, material('#7a808e'))
  c.rect(42, 25, 53, 39, material('#15121e'), flat)
  c.ellipse(47.5, 36, 4, 3, material('#f59e0b'), flat)
  c.ellipse(47.5, 37, 2, 1.5, material('#fde68a'), flat)
}

/** Map: a big parchment map with mountains, a river, woods and a dotted road. */
function map(c) {
  c.rect(0, 0, WIDTH - 1, HEIGHT - 1, material('#d8c8a0'), flat)
  c.rect(0, 0, WIDTH - 1, HEIGHT - 1, material('#d8c8a0'))
  for (const [x, y] of [[14, 14], [22, 12], [30, 15]]) c.polygon([[x - 6, y + 6], [x, y - 4], [x + 6, y + 6]], material('#8a7a5a'))
  for (let x = 0; x < WIDTH; x++) c.set(x, Math.round(34 + Math.sin(x / 7) * 4), '#3a6fd0')
  for (let x = 0; x < WIDTH; x++) c.set(x, Math.round(35 + Math.sin(x / 7) * 4), '#5a8fe0')
  for (const [x, y] of [[62, 12], [68, 15], [74, 11], [80, 16], [70, 20]]) c.ellipse(x, y, 3, 3, material('#4f9a3e'))
  for (let x = 10; x < 88; x += 3) c.set(x, Math.round(46 - x / 12), '#8a4a2a')
  c.dots([[86, 38], [87, 39], [88, 40], [88, 38], [86, 40]], '#b8483a')
}

/** Inn: a warm wooden taproom with a bar, barrels and a hanging lantern. */
function inn(c) {
  plankWall(c)
  woodFloor(c)
  // Shelves of bottles behind the bar.
  c.rect(10, 10, 60, 11, material('#3a2410'), flat)
  for (let x = 12; x < 60; x += 4) c.rect(x, 5, x + 1, 9, material(['#4f9a3e', '#b8483a', '#3a6fd0'][x % 3]), flat)
  // The bar counter.
  c.rect(4, 28, 66, 39, material('#8a5a2b'))
  c.rect(4, 28, 66, 29, material('#a86a3b'), flat)
  for (const x of [16, 34, 52]) c.rect(x, 24, x + 3, 27, material('#e2b848'), flat)
  barrel(c, 78, 34)
  barrel(c, 89, 34)
  // A lantern hanging from the beam.
  c.rect(80, 0, 80, 10, material('#3a2a1a'), flat)
  c.ellipse(80, 14, 6, 6, material('#7a5a30'), flat)
  c.rect(78, 11, 82, 16, material('#fde68a'), flat)
}

/** Quests: a road through the woods at dusk, with a signpost. */
function quests(c) {
  c.rect(0, 0, WIDTH - 1, 30, material('#3a3a6a'), flat)
  c.rect(0, 0, WIDTH - 1, 10, material('#2a2a5a'), flat)
  c.ellipse(70, 22, 9, 9, material('#f5a742'), flat)
  c.rect(0, 26, WIDTH - 1, HEIGHT - 1, material('#2f5a2a'), flat)
  for (const [x, h] of [[6, 22], [16, 18], [26, 24], [84, 20], [92, 26], [76, 16]]) c.polygon([[x - 6, 34], [x, 34 - h], [x + 6, 34]], material('#1f4a24'))
  c.polygon([[40, HEIGHT], [56, HEIGHT], [50, 26], [47, 26]], material('#8a6a42'), plain)
  // The signpost beside the road.
  c.rect(62, 30, 63, 46, material('#6a4024'), flat)
  c.polygon([[58, 31], [70, 31], [72, 33], [70, 35], [58, 35]], material('#9a6034'))
}

/** Mail: a writing desk with letters, a quill and a candle by a window. */
function mail(c) {
  plankWall(c, '#5a3a24')
  // The window with night outside.
  c.rect(60, 6, 84, 26, material('#6a4024'))
  c.rect(62, 8, 82, 24, material('#1f2a4a'), flat)
  c.rect(72, 8, 72, 24, material('#6a4024'), flat)
  c.dots([[65, 11], [78, 13], [68, 19]], '#fde68a')
  // The desk.
  c.rect(0, 32, WIDTH - 1, HEIGHT - 1, material('#7a4a2a'))
  c.rect(0, 32, WIDTH - 1, 33, material('#9a6034'), flat)
  for (const [x, y] of [[12, 36], [20, 40], [30, 37]]) c.rect(x, y, x + 10, y + 6, material('#e8dcc0'))
  c.ellipse(36, 42, 1.5, 1.5, material('#b8483a'), flat)
  c.line([46, 44], [54, 28], 1, material('#f4f1e6'), flat)
  // The candle.
  c.rect(70, 28, 73, 34, material('#f4f1e6'))
  c.ellipse(71.5, 25, 1.5, 2.5, material('#f59e0b'), flat)
}

/** Barracks: a plank wall with bunks and a rack of spears. */
function barracks(c) {
  plankWall(c, '#5a4030')
  woodFloor(c, '#3a2a1a')
  for (const y of [14, 30]) {
    c.rect(6, y, 40, y + 4, material('#8a5a2b'))
    c.rect(8, y - 3, 38, y, material('#a8483a'), flat)
    c.rect(8, y - 3, 13, y, material('#e8e0c8'), flat)
  }
  c.rect(6, 10, 7, 39, material('#6a4024'), flat)
  c.rect(39, 10, 40, 39, material('#6a4024'), flat)
  // The spear rack.
  c.rect(58, 32, 90, 34, material('#6a4024'))
  for (let x = 60; x < 90; x += 6) {
    c.rect(x, 6, x, 34, material('#8a5a2b'), flat)
    c.polygon([[x - 1.5, 7], [x + 0.5, 1], [x + 2.5, 7]], material('#c4cad8'), plain)
  }
}

/** Armory: a stone wall hung with shields and crossed swords, and an anvil. */
function armory(c) {
  stoneWall(c, '#525866')
  stoneFloor(c)
  for (const [x, color] of [[14, '#3a6fd0'], [48, '#b8483a'], [82, '#4f9a3e']]) {
    c.polygon([[x - 7, 8], [x + 7, 8], [x + 7, 18], [x, 26], [x - 7, 18]], material(color))
    c.rect(x - 1, 9, x, 23, material('#e2b848'), flat)
  }
  for (const x of [31, 65]) {
    c.line([x - 6, 8], [x + 6, 26], 1.5, material('#c4cad8'), plain)
    c.line([x + 6, 8], [x - 6, 26], 1.5, material('#c4cad8'), plain)
  }
  // The anvil.
  c.polygon([[38, 38], [58, 38], [54, 42], [42, 42]], material('#4a505e'))
  c.rect(45, 42, 51, 48, material('#3a3e4a'))
  c.rect(40, 48, 56, 50, material('#3a3e4a'))
}

/** Magic Academy: a tower room at night with bookshelves, a star window and a glowing crystal. */
function magicAcademy(c) {
  stoneWall(c, '#3a3458')
  stoneFloor(c, '#2a2640')
  bookshelf(c, 2, 4, 24, 39)
  bookshelf(c, 72, 4, 94, 39)
  // A round window full of stars.
  c.ellipse(48, 16, 12, 12, material('#6a6080'))
  c.ellipse(48, 16, 10, 10, material('#151535'), flat)
  c.dots([[43, 11], [52, 9], [47, 20], [55, 17], [41, 18]], '#fde68a')
  // The crystal on its stand, glowing.
  c.ellipse(48, 34, 7, 7, material('#4a3a7a'), flat)
  c.polygon([[48, 27], [52, 34], [48, 41], [44, 34]], material('#a855f7'))
  c.rect(44, 41, 52, 44, material('#6a4024'))
}

/** Temple: white columns, a golden altar and light falling from a high window. */
function temple(c) {
  stoneWall(c, '#8a8474')
  stoneFloor(c, '#6a6458')
  c.polygon([[40, 0], [56, 0], [66, FLOOR_Y], [30, FLOOR_Y]], material('#b8a870'), flat)
  c.ellipse(48, 7, 6, 6, material('#f5c542'), flat)
  for (const x of [8, 22, 74, 88]) {
    c.rect(x - 3, 4, x + 3, 39, material('#e8e2d0'))
    c.rect(x - 4, 2, x + 4, 4, material('#c8c2b0'))
    c.rect(x - 4, 38, x + 4, 40, material('#c8c2b0'))
  }
  c.rect(38, 30, 58, 40, material('#e2b848'))
  c.rect(46, 24, 50, 30, material('#f4f1e6'))
}

/** Info: a quiet library, all bookshelves, with a reading table. */
function info(c) {
  plankWall(c, '#4a3020')
  woodFloor(c)
  bookshelf(c, 2, 4, 30, 39)
  bookshelf(c, 34, 4, 62, 39)
  bookshelf(c, 66, 4, 94, 39)
  c.rect(30, 44, 66, 46, material('#8a5a2b'))
  c.rect(42, 41, 52, 43, material('#e8dcc0'))
}

/** Settings: a tinkerer's workshop wall with big gears and a pegboard of tools. */
function settings(c) {
  plankWall(c, '#4a4a4a')
  woodFloor(c, '#333333')
  for (const [x, y, r] of [[22, 18, 11], [42, 26, 7], [72, 16, 9]]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      c.line([x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6], [x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2)], 3, material('#8a93a8'), plain)
    }
    c.ellipse(x, y, r, r, material('#a8afbd'))
    c.ellipse(x, y, r / 3, r / 3, material('#2a2a2a'), flat)
  }
}

const SCENES = {
  home,
  map,
  inn,
  quests,
  mail,
  barracks,
  armory,
  'magic-academy': magicAcademy,
  temple,
  info,
  settings,
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(SCENES)) {
  const canvas = new Canvas(WIDTH, HEIGHT)
  draw(canvas)
  writeFileSync(join(OUT_DIR, `${id}.svg`), canvas.toSvg())
}
console.log('Drew', Object.keys(SCENES).length, 'screen backgrounds.')
