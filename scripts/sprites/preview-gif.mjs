/**
 * The preview GIF of every sprite sheet, written by
 * `node scripts/draw-sprite-sheets.mjs --preview` (it needs ImageMagick's `convert`).
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { toPng } from '../sprite-templates/png.mjs'
import { FRAME, FRAMES_PER_ROW, ROWS } from './frame.mjs'

/** Where the preview goes. Set SPRITE_PREVIEW_DIR to put it somewhere else. */
const PREVIEW_DIR = process.env.SPRITE_PREVIEW_DIR ?? '/tmp/sprite-preview'
const SCALE = 4
const GAP = 6
const BACKGROUND = '#0b1514'

/** Frame `c` of a sheet's row `r`, as a grid of colours. */
const cut = (canvas, r, c) => {
  return Array.from({ length: FRAME }, (_, y) => Array.from({ length: FRAME }, (_, x) => canvas.pixels[r * FRAME + y]?.[c * FRAME + x] ?? null))
}

/** Stacks frames: later ones cover earlier ones. */
const stack = (...layers) => {
  return Array.from({ length: FRAME }, (_, y) => Array.from({ length: FRAME }, (_, x) => layers.reduce((color, layer) => layer[y][x] ?? color, null)))
}

/**
 * One GIF frame per animation frame. Each line shows one armor wearing one
 * weapon, playing that weapon's own attack row and then idle; enemies get
 * lines of their own, each playing idle then attack.
 */
export const writePreview = ({ sheets, weapons }) => {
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
    writeFileSync(file, toPng(withBackground(grid(lines))))
    files.push(file)
  }
  execFileSync('convert', ['-delay', '20', '-loop', '0', ...files, join(PREVIEW_DIR, 'preview.gif')])
}

/** The list cut into pieces of `size` (the last one may be shorter). */
const chunks = (list, size) => {
  const out = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

/** Lines of frames as one big grid of colours, each frame scaled up SCALE times with a gap between. */
const grid = (lines) => {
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

/** The grid with every see-through pixel filled with the dark background colour. */
const withBackground = (pixels) => {
  return pixels.map((line) => line.map((color) => color ?? BACKGROUND))
}
