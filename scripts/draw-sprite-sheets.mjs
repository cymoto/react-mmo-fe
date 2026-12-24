/**
 * Draws the layered sprite sheets ("paper doll" animation) into public/art/sprites/
 * as PNG pictures, plus layout.json, which says how to cut them into frames.
 * Run it with:  node scripts/draw-sprite-sheets.mjs
 * Add --preview to also write an animated GIF to /tmp/sprite-preview/ (or SPRITE_PREVIEW_DIR)
 * (that needs ImageMagick's `convert`).
 *
 * How the layers work:
 * - Every sheet is a grid of frames (see scripts/sprites/frame.mjs for the
 *   size, the rows and the poses). Each row is one animation and each column
 *   one frame of it. Nothing is rotated: each frame is drawn on its own.
 * - body.png is a plain person. Each armor sheet (armor/<id>.png) is drawn
 *   over the body in the same poses, and each weapon sheet (weapons/<id>.png)
 *   in the hand. The game stacks body, armor, weapon, and steps through the
 *   frames of one row.
 * - Enemy sheets (enemies/<kind>.png) are whole on their own, with two rows:
 *   idle and attack. They're mirrored so enemies face left, toward the heroes.
 *   An enemy with a special move can have more rows after those two (the
 *   dragon's "breathe"): any extra key in its module's `rows`. layout.json
 *   lists them under enemyExtraRows, so the game knows that sheet is taller.
 *
 * - Effect sheets (effects/<id>.png) are the little animations in a fight
 *   card: an arrow flying, a Fireball bursting, a Heal glowing. Each is one
 *   row of frames, and each effect picks its own frame size (16, 24, 32 or 48).
 *
 * Each armor, weapon, enemy and effect is its own file in scripts/sprites/armor/,
 * weapons/, enemies/ or effects/, which this script finds by itself. To add one, add a
 * file there (copy one that's already there) and run the script again.
 *
 * Custom sheets drawn by hand go in public/art/sprites/custom/ and win over
 * these placeholders (see public/art/sprites/README.md).
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { drawBody } from './sprites/body.mjs'
import { Canvas, ENEMY_ROWS, FRAME, FRAMES_PER_ROW, POSES, ROWS, weaponRows } from './sprites/frame.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(HERE, '..', 'public', 'art', 'sprites')

// ---------------------------------------------------------------------------
// Finding the layers
// ---------------------------------------------------------------------------

/** Every module in scripts/sprites/<folder>/, sorted by file name. Each exports `id` and `draw`. */
async function layersIn(folder) {
  const dir = join(HERE, 'sprites', folder)
  const files = readdirSync(dir).filter((name) => name.endsWith('.mjs')).sort()
  return Promise.all(files.map((name) => import(pathToFileURL(join(dir, name)).href)))
}

// ---------------------------------------------------------------------------
// Making sheets
// ---------------------------------------------------------------------------

/** One frame: a fresh canvas, drawn on, outlined. */
function frame(draw, pose, row) {
  const canvas = new Canvas(FRAME, FRAME)
  draw(canvas, pose, row)
  canvas.outline()
  return canvas
}

/**
 * A whole sheet: every row's frames, laid out in a grid. `mirror` flips each frame (for enemies, who face left).
 * Rows not in `drawnRows` are left empty (a sword sheet has no shooting frames), but keep their place in the grid.
 */
function sheet(rows, posesFor, draw, mirror = false, drawnRows = rows) {
  const big = new Canvas(FRAME * FRAMES_PER_ROW, FRAME * rows.length)
  rows.forEach((row, r) => {
    if (!drawnRows.includes(row)) return
    posesFor(row).forEach((pose, c) => {
      const one = frame(draw, pose, row)
      for (let y = 0; y < FRAME; y++) {
        for (let x = 0; x < FRAME; x++) {
          const color = one.pixels[y][mirror ? FRAME - 1 - x : x]
          if (color) big.set(c * FRAME + x, r * FRAME + y, color)
        }
      }
    })
  })
  return big
}

/**
 * An effect sheet: its frames side by side in one row. Effect modules export
 * `frames`, `size` (each frame is size x size) and draw(canvas, frameIndex);
 * no outline is added, since glows and sparks shouldn't have one (a module
 * outlines itself when it wants one, like the arrow).
 */
function effectSheet(effect) {
  const big = new Canvas(effect.size * effect.frames, effect.size)
  for (let f = 0; f < effect.frames; f++) {
    const one = new Canvas(effect.size, effect.size)
    effect.draw(one, f)
    one.pixels.forEach((line, y) => line.forEach((color, x) => color && big.set(f * effect.size + x, y, color)))
  }
  return big
}

/** An enemy sheet's rows: the usual idle and attack, then any extra rows its module draws (like the dragon's "breathe"). */
function enemyRowsOf(layer) {
  return [...ENEMY_ROWS, ...extraRowsOf(layer)]
}

/** The rows an enemy module draws beyond idle and attack, in the order it lists them. */
function extraRowsOf(layer) {
  return Object.keys(layer.rows).filter((row) => !ENEMY_ROWS.includes(row))
}

/** Each enemy with extra rows, and those rows, like { dragon: ['breathe'] }. Enemies with none are left out. */
function enemyExtraRows(enemies) {
  return Object.fromEntries(enemies.filter((layer) => extraRowsOf(layer).length > 0).map((layer) => [layer.id, extraRowsOf(layer)]))
}

/** What the game needs to know to cut the sheets into frames, and which sheets there are. */
function layout(armor, weapons, enemies, effects) {
  return {
    frame: FRAME,
    framesPerRow: FRAMES_PER_ROW,
    heroRows: ROWS,
    enemyRows: ENEMY_ROWS,
    // The few enemy sheets with more rows than idle and attack (each one's extra rows, in order).
    enemyExtraRows: enemyExtraRows(enemies),
    // Where the front and back hands are in each hero frame, so a custom weapon sheet can be drawn to fit.
    hands: Object.fromEntries(ROWS.map((row) => [row, POSES[row].map((pose) => ({ front: pose.front, back: pose.back }))])),
    armor: armor.map((layer) => layer.id),
    // Each weapon's attack row, and every row its sheet draws (the rest of its sheet is empty).
    weapons: weapons.map((layer) => ({ id: layer.id, row: layer.attackRow ?? 'swing', rows: weaponRows(layer.attackRow) })),
    enemies: enemies.map((layer) => layer.id),
    // Effect sheets are one row each, so each one says its own frame size and count.
    effects: effects.map((effect) => ({ id: effect.id, size: effect.size, frames: effect.frames })),
  }
}

async function drawEverything() {
  const [armor, weapons, enemies, effects] = await Promise.all([layersIn('armor'), layersIn('weapons'), layersIn('enemies'), layersIn('effects')])
  const heroPoses = (row) => POSES[row]
  const sheets = {
    body: sheet(ROWS, heroPoses, drawBody),
    armor: Object.fromEntries(armor.map((layer) => [layer.id, sheet(ROWS, heroPoses, layer.draw)])),
    weapons: Object.fromEntries(weapons.map((layer) => [layer.id, sheet(ROWS, heroPoses, layer.draw, false, weaponRows(layer.attackRow))])),
    enemies: Object.fromEntries(enemies.map((layer) => [layer.id, sheet(enemyRowsOf(layer), (row) => layer.rows[row], layer.draw, true)])),
    effects: Object.fromEntries(effects.map((effect) => [effect.id, effectSheet(effect)])),
  }
  const write = (folder, id, canvas) => {
    mkdirSync(join(OUT_DIR, folder), { recursive: true })
    writeFileSync(join(OUT_DIR, folder, `${id}.png`), toPng(canvas.pixels))
  }
  write('.', 'body', sheets.body)
  for (const kind of ['armor', 'weapons', 'enemies', 'effects']) for (const [id, canvas] of Object.entries(sheets[kind])) write(kind, id, canvas)
  writeFileSync(join(OUT_DIR, 'layout.json'), JSON.stringify(layout(armor, weapons, enemies, effects), null, 2) + '\n')
  return { sheets, weapons }
}

// ---------------------------------------------------------------------------
// The preview GIF (only with --preview)
// ---------------------------------------------------------------------------

/** Where the preview goes. Set SPRITE_PREVIEW_DIR to put it somewhere else. */
const PREVIEW_DIR = process.env.SPRITE_PREVIEW_DIR ?? '/tmp/sprite-preview'
const SCALE = 4
const GAP = 6
const BACKGROUND = '#0b1514'

/** Frame `c` of a sheet's row `r`, as a grid of colours. */
function cut(canvas, r, c) {
  return Array.from({ length: FRAME }, (_, y) => Array.from({ length: FRAME }, (_, x) => canvas.pixels[r * FRAME + y]?.[c * FRAME + x] ?? null))
}

/** Stacks frames: later ones cover earlier ones. */
function stack(...layers) {
  return Array.from({ length: FRAME }, (_, y) => Array.from({ length: FRAME }, (_, x) => layers.reduce((color, layer) => layer[y][x] ?? color, null)))
}

/**
 * One GIF frame per animation frame. Each line shows one armor wearing one
 * weapon, playing that weapon's own attack row and then idle; enemies get
 * lines of their own, each playing idle then attack.
 */
function writePreview({ sheets, weapons }) {
  mkdirSync(PREVIEW_DIR, { recursive: true })
  const armorIds = Object.keys(sheets.armor)
  const weaponIds = weapons.map((w) => w.id)
  const attackRow = Object.fromEntries(weapons.map((w) => [w.id, w.attackRow ?? 'swing']))
  const files = []
  for (let c = 0; c < FRAMES_PER_ROW; c++) {
    const heroes = weaponIds.map((weapon, i) => {
      const armor = sheets.armor[armorIds[i % armorIds.length]]
      const r = ROWS.indexOf(attackRow[weapon])
      return stack(cut(sheets.body, r, c), cut(armor, r, c), cut(sheets.weapons[weapon], r, c))
    })
    const enemies = Object.values(sheets.enemies).map((canvas) => cut(canvas, 1, c))
    const lines = [...chunks(heroes, 7), ...chunks(enemies, 7)]
    const file = join(PREVIEW_DIR, `frame${c}.png`)
    writeFileSync(file, toPng(grid(lines), BACKGROUND))
    files.push(file)
  }
  execFileSync('convert', ['-delay', '20', '-loop', '0', ...files, join(PREVIEW_DIR, 'preview.gif')])
}

function chunks(list, size) {
  const out = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

/** Lines of frames as one big grid of colours, each frame scaled up SCALE times with a gap between. */
function grid(lines) {
  const cell = FRAME * SCALE + GAP
  const width = Math.max(...lines.map((line) => line.length)) * cell
  const height = lines.length * cell
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const f = lines[Math.floor(y / cell)][Math.floor(x / cell)]
      const fx = Math.floor((x % cell) / SCALE)
      const fy = Math.floor((y % cell) / SCALE)
      return f && fx < FRAME && fy < FRAME ? f[fy][fx] : null
    }),
  )
}

// ---------------------------------------------------------------------------
// Writing a PNG (see-through where nothing is drawn, unless a background is given)
// ---------------------------------------------------------------------------

function toPng(pixels, background = null) {
  const height = pixels.length
  const width = pixels[0].length
  const stride = width * 4 + 1
  const raw = Buffer.alloc(stride * height)
  pixels.forEach((line, y) => {
    raw[y * stride] = 0
    line.forEach((color, x) => {
      const fill = color ?? background
      if (!fill) return
      const at = y * stride + 1 + x * 4
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16))
      raw[at] = r
      raw[at + 1] = g
      raw[at + 2] = b
      raw[at + 3] = 255
    })
  })
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // 8 bits per channel
  header[9] = 6 // red, green, blue and see-through (alpha)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([length, body, crc])
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return crc ^ 0xffffffff
}

const drawn = await drawEverything()
if (process.argv.includes('--preview')) writePreview(drawn)
console.log(
  'Drew the body,',
  Object.keys(drawn.sheets.armor).length,
  'armor,',
  Object.keys(drawn.sheets.weapons).length,
  'weapon,',
  Object.keys(drawn.sheets.enemies).length,
  'enemy and',
  Object.keys(drawn.sheets.effects).length,
  'effect sprite sheets.',
)

// Redraw the templates too, so every new or changed sheet gets a matching template
// (with this new placeholder art faint underneath). See scripts/draw-sprite-templates.mjs.
await import('./draw-sprite-templates.mjs')
