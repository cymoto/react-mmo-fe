/**
 * Small helpers shared by the naval art scripts.
 *
 * - The pictures are drawn on the shared pixel Canvas (scripts/pixel-canvas.mjs):
 *   a grid of pixels where each pixel holds a colour or null (see-through).
 * - gridCanvas() turns a hand-drawn letter grid (one letter per pixel) into a Canvas.
 * - savePicture() writes a Canvas as public/art/naval/<name>.svg.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas } from '../pixel-canvas.mjs'

/** Where every naval picture is saved. */
export const NAVAL_ART_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'art', 'naval')

/**
 * Makes a Canvas from rows of letters. Each letter is looked up in `colours`;
 * a letter that isn't there (like '.') stays see-through.
 */
export const gridCanvas = (rows, colours) => {
  const canvas = new Canvas(rows[0].length, rows.length)
  rows.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter in colours) canvas.set(x, y, colours[letter])
    })
  })
  return canvas
}

/** Writes the canvas as public/art/naval/<name>.svg and says so (a name like "ships/escort-up" goes in a subfolder). */
export const savePicture = (name, canvas) => {
  const file = join(NAVAL_ART_DIR, `${name}.svg`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, canvas.toSvg())
  console.log(`Wrote ${file} (${canvas.width} x ${canvas.height})`)
}
