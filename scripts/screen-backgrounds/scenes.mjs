/**
 * The screen backgrounds, one drawing function per screen. Each draws its scene
 * on the canvas it's given (WIDTH x HEIGHT pixels), mostly from the shared pieces in pieces.mjs.
 */
import { material } from '../pixel-canvas.mjs'
import { WIDTH, HEIGHT, FLOOR_Y, flat, plain, stoneWall, plankWall, woodFloor, stoneFloor, banner, torch, bookshelf, barrel } from './pieces.mjs'

/** Home: the castle's great hall, with banners, torches and a fireplace. */
const home = (c) => {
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
const map = (c) => {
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
const inn = (c) => {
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
const quests = (c) => {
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

/** Expeditions: rocky hills under a night sky, with a cave mouth and a lantern on the path up to it. */
const expeditions = (c) => {
  c.rect(0, 0, WIDTH - 1, 30, material('#1e2440'), flat)
  c.dots([[8, 4], [20, 9], [33, 3], [58, 6], [71, 2], [88, 8]], '#c8d0e8')
  for (const [x, h] of [[14, 22], [38, 30], [66, 26], [90, 20]]) c.polygon([[x - 22, 40], [x, 40 - h], [x + 22, 40]], material('#4a4e5e'))
  c.rect(0, 36, WIDTH - 1, HEIGHT - 1, material('#3a3a30'), flat)
  // The cave mouth in the big middle hill.
  c.ellipse(38, 30, 5, 5, material('#0e0c14'), flat)
  c.rect(33, 30, 43, 36, material('#0e0c14'), flat)
  // The path up to it, and a lantern on a post beside it.
  c.polygon([[30, HEIGHT], [48, HEIGHT], [42, 36], [35, 36]], material('#6a5a3e'), plain)
  c.rect(56, 34, 56, 46, material('#6a4024'), flat)
  c.rect(54, 32, 58, 35, material('#fde68a'), flat)
}

/** Mail: a writing desk with letters, a quill and a candle by a window. */
const mail = (c) => {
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
const barracks = (c) => {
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
const armory = (c) => {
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

/** Bazaar: market stalls under striped awnings, with shelves of red potions and barrels. */
const bazaar = (c) => {
  plankWall(c, '#5a3a24')
  woodFloor(c)
  for (const [x0, x1, color] of [[4, 42, '#b8483a'], [54, 92, '#14b8a6']]) {
    // The awning: stripes of the stall's colour and cream.
    for (let x = x0; x <= x1; x += 6) c.rect(x, 4, Math.min(x + 2, x1), 10, material(color))
    for (let x = x0 + 3; x <= x1; x += 6) c.rect(x, 4, Math.min(x + 2, x1), 10, material('#e8dcc0'))
    c.rect(x0, 11, x0 + 1, 39, material('#8a5a2b'))
    c.rect(x1 - 1, 11, x1, 39, material('#8a5a2b'))
    // A shelf of potions, then the counter.
    c.rect(x0 + 2, 22, x1 - 2, 23, material('#6a4024'))
    for (let x = x0 + 5; x < x1 - 3; x += 5) c.ellipse(x, 19, 1.5, 2, material('#d8402a'))
    c.rect(x0 + 2, 32, x1 - 2, 39, material('#7a4a28'))
  }
  barrel(c, 48, 38)
}

/** Magic Academy: a tower room at night with bookshelves, a star window and a glowing crystal. */
const magicAcademy = (c) => {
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
const temple = (c) => {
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
const info = (c) => {
  plankWall(c, '#4a3020')
  woodFloor(c)
  bookshelf(c, 2, 4, 30, 39)
  bookshelf(c, 34, 4, 62, 39)
  bookshelf(c, 66, 4, 94, 39)
  c.rect(30, 44, 66, 46, material('#8a5a2b'))
  c.rect(42, 41, 52, 43, material('#e8dcc0'))
}

/** Settings: a tinkerer's workshop wall with big gears and a pegboard of tools. */
const settings = (c) => {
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

/** Every scene by its id (the file name, like "magic-academy"). */
export const SCENES = {
  home,
  map,
  inn,
  quests,
  expeditions,
  mail,
  barracks,
  armory,
  bazaar,
  'magic-academy': magicAcademy,
  temple,
  info,
  settings,
  // The Admin tab (only the admin sees it) shares the Settings workshop.
  admin: settings,
}
