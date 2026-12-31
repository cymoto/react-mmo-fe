/**
 * Draws a small pixel-art icon for each tab button along the top of the
 * page into public/art/tabs/<id>.svg (the id is the tab's name in lower
 * case with dashes, like "magic-academy"), plus one for the Unit management group.
 * Run it with:  node scripts/draw-tab-icons.mjs
 *
 * Each icon is 18 x 18: drawn inside a 16 x 16 square with a 1 pixel margin
 * for the dark outline that goes round it. It uses the same shaded-shape
 * canvas as the other pictures (see scripts/pixel-canvas.mjs).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'tabs')
const SIZE = 18

const TEAL = material('#14b8a6')
const STONE = material('#a8afbd')
const WOOD = material('#9a6034')
const DARK_WOOD = material('#6a4024')
const STEEL = material('#c4cad8')
const GOLD = material('#e2b848')
const RED = material('#b8483a')
const PAPER = material('#e8dcc0')
const PURPLE = material('#a855f7')
const BLUE = material('#3a6fd0')
const FOAM = material('#f4f1e6')
const GREEN = material('#4f9a3e')
const SHINE = '#ffffff'

/** Home: a little house with a teal roof, a door and a lit window. */
const home = (c) => {
  c.polygon([[1, 9], [9, 1], [17, 9]], TEAL)
  c.rect(3, 9, 14, 16, PAPER)
  c.rect(7, 12, 9, 16, DARK_WOOD, { edge: false })
  c.rect(11, 11, 12, 12, material('#fde68a'), { edge: false, flat: true })
}

/** Map: an unrolled map with a dotted path and a red X. */
const map = (c) => {
  c.polygon([[1, 3], [6, 1], [11, 3], [16, 1], [16, 15], [11, 17], [6, 15], [1, 17]], PAPER)
  c.rect(6, 2, 6, 15, material('#c8b890'), { edge: false, flat: true })
  c.rect(11, 3, 11, 16, material('#c8b890'), { edge: false, flat: true })
  c.dots([[3, 13], [4, 11], [6, 10], [8, 9], [10, 8]], '#6a4024')
  c.dots([[12, 5], [14, 7], [13, 6], [14, 5], [12, 7]], '#b8483a')
}

/** Inn: a frothy mug of ale. */
const inn = (c) => {
  c.rect(3, 6, 11, 16, GOLD)
  c.ellipse(7.5, 5, 5, 2.5, FOAM)
  c.line([12, 8], [15, 9], 2, DARK_WOOD)
  c.line([15, 9], [15, 13], 2, DARK_WOOD)
  c.line([15, 13], [12, 14], 2, DARK_WOOD)
  c.rect(4, 8, 4, 14, material('#f5d77a'), { edge: false, flat: true })
}

/** Barracks: a soldier's helmet with a red plume. */
const barracks = (c) => {
  c.polygon([[8, 1], [12, 1], [14, 4], [9, 6]], RED)
  c.ellipse(9, 10, 7, 6, STEEL)
  c.rect(2, 10, 16, 16, STEEL)
  c.rect(5, 10, 13, 11, material('#15121e'), { edge: false, flat: true })
  c.rect(8, 12, 10, 16, material('#8a93a8'), { edge: false, flat: true })
  c.dots([[5, 7], [6, 6]], SHINE)
}

/** Armory: a shield with a sword behind it. */
const armory = (c) => {
  c.line([2, 2], [15, 15], 2, STEEL)
  c.line([12, 12], [16, 16], 2.5, DARK_WOOD)
  c.polygon([[3, 4], [13, 4], [13, 10], [8, 16], [3, 10]], BLUE)
  c.polygon([[7, 4], [9, 4], [9, 14], [8, 15], [7, 14]], GOLD, { edge: false })
}

/** Bazaar: a market stall with a striped red and white awning, and a red potion on its counter. */
const bazaar = (c) => {
  c.polygon([[1, 6], [3, 1], [15, 1], [17, 6]], PAPER)
  for (const x of [3, 9, 15]) c.polygon([[x - 1, 6], [x, 1], [x + 2, 1], [x + 1, 6]], RED, { edge: false })
  c.rect(2, 7, 3, 16, WOOD)
  c.rect(14, 7, 15, 16, WOOD)
  c.rect(1, 13, 16, 15, DARK_WOOD)
  c.rect(8, 8, 9, 8, WOOD, { edge: false })
  c.ellipse(8.5, 11, 2.5, 2, RED)
  c.dots([[7, 10]], SHINE)
}

/** Magic Academy: a wizard's hat with stars. */
const magicAcademy = (c) => {
  c.polygon([[9, 1], [14, 13], [4, 13]], PURPLE)
  c.ellipse(9, 14, 8, 2.5, material('#7c3aed'))
  c.rect(5, 11, 13, 12, GOLD, { edge: false })
  c.dots([[9, 6], [8, 7], [10, 7], [9, 8], [11, 10]], '#fde68a')
}

/** Temple: a golden sun with rays (the gods' light). */
const temple = (c) => {
  for (const [x0, y0, x1, y1] of [[9, 0, 9, 3], [9, 14, 9, 17], [0, 9, 3, 9], [14, 9, 17, 9], [3, 3, 5, 5], [13, 13, 15, 15], [3, 15, 5, 13], [13, 5, 15, 3]]) c.line([x0, y0], [x1, y1], 1.6, GOLD, { edge: false })
  c.ellipse(9, 9, 5, 5, material('#f5c542'))
  c.dots([[7, 7], [8, 6]], SHINE)
}

/** Quests: a rolled scroll with a red wax seal. */
const quests = (c) => {
  c.rect(3, 3, 14, 14, PAPER)
  c.ellipse(3, 8.5, 2, 6, material('#c8b890'))
  c.ellipse(15, 8.5, 2, 6, material('#c8b890'))
  for (const y of [6, 8, 10]) c.rect(5, y, 11, y, material('#8a7a5a'), { edge: false, flat: true })
  c.ellipse(11, 13, 2.5, 2.5, RED)
}

/** Expeditions: a brass compass with a red and white needle (a trip out to bring back resources). */
const expeditions = (c) => {
  c.ellipse(9, 9, 7.5, 7.5, GOLD)
  c.ellipse(9, 9, 5.5, 5.5, material('#1e2a36'), { edge: false })
  c.polygon([[9, 3.5], [10.5, 9], [7.5, 9]], RED, { edge: false })
  c.polygon([[7.5, 9], [10.5, 9], [9, 14.5]], FOAM, { edge: false })
  c.dots([[9, 9]], '#e2b848')
  c.dots([[6, 5]], SHINE)
}

/** Mail: an envelope. */
const mail = (c) => {
  c.rect(1, 4, 16, 14, PAPER)
  c.line([1, 4], [8.5, 10], 1.2, material('#a89878'), { edge: false })
  c.line([16.5, 4], [8.5, 10], 1.2, material('#a89878'), { edge: false })
  c.ellipse(8.5, 10, 1.5, 1.5, RED, { edge: false })
}

/** Info: an open book. */
const info = (c) => {
  c.polygon([[1, 3], [8, 4], [8, 16], [1, 15]], FOAM)
  c.polygon([[9, 4], [16, 3], [16, 15], [9, 16]], FOAM)
  c.rect(8, 4, 8, 16, DARK_WOOD, { edge: false })
  for (const y of [7, 9, 11]) {
    c.rect(3, y, 6, y, material('#8a93a8'), { edge: false, flat: true })
    c.rect(11, y, 14, y, material('#8a93a8'), { edge: false, flat: true })
  }
}

/** Settings: a cog. */
const settings = (c) => {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4
    c.line([9 + Math.cos(angle) * 4, 9 + Math.sin(angle) * 4], [9 + Math.cos(angle) * 7.5, 9 + Math.sin(angle) * 7.5], 3, STONE)
  }
  c.ellipse(9, 9, 5.5, 5.5, STONE)
  c.ellipse(9, 9, 2, 2, material('#15121e'), { edge: false, flat: true })
}

/** Admin (only the admin sees it): a gold crown with a teal gem. */
const admin = (c) => {
  c.polygon([[2, 14], [2, 5], [5.5, 9], [9, 3], [12.5, 9], [16, 5], [16, 14]], GOLD)
  c.rect(2, 13, 16, 15, GOLD)
  c.ellipse(9, 11, 1.6, 1.6, TEAL, { edge: false })
}

/** Unit management (the group of tabs): two swords crossed over a green banner. */
const unitManagement = (c) => {
  c.rect(5, 2, 12, 12, GREEN)
  c.polygon([[5, 12], [12, 12], [8.5, 16]], GREEN)
  c.line([2, 2], [15, 15], 1.6, STEEL)
  c.line([15, 2], [2, 15], 1.6, STEEL)
  c.dots([[3, 14], [14, 14]], '#e2b848')
}

const ICONS = {
  home,
  map,
  inn,
  barracks,
  armory,
  bazaar,
  'magic-academy': magicAcademy,
  temple,
  quests,
  expeditions,
  mail,
  info,
  settings,
  admin,
  'unit-management': unitManagement,
}

/** Draws one icon on a fresh canvas, outlined. */
const drawIcon = (draw) => {
  const canvas = new Canvas(SIZE, SIZE)
  draw(canvas)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, draw] of Object.entries(ICONS)) writeFileSync(join(OUT_DIR, `${id}.svg`), drawIcon(draw))
console.log('Drew', Object.keys(ICONS).length, 'tab icons.')
