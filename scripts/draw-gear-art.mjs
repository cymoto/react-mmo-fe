/**
 * Draws the pixel art for every spell, usable item (the potion) and battle grid tile (grass,
 * mountain, lake, ice, a ship's deck and mast...), and saves each one as a small SVG in public/art/.
 * Run it with:  node scripts/draw-gear-art.mjs
 * (Armor and weapons are drawn at a higher resolution by
 * scripts/draw-armor-art.mjs and scripts/draw-weapon-art.mjs.)
 *
 * How it works:
 * - Each picture is a 16 x 16 grid of letters. "." is see-through, and every
 *   other letter is a colour from that picture's palette.
 * - The script adds a 1-pixel dark outline around everything, which is
 *   what makes it read as pixel art.
 *
 * The letter grids are in scripts/gear-art/ (spells.mjs, items.mjs and tiles.mjs).
 *
 * To change a picture, edit its letters or colours there and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SPELLS } from './gear-art/spells.mjs'
import { ITEMS } from './gear-art/items.mjs'
import { TILES } from './gear-art/tiles.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art')
const OUTLINE = '#1b1f2a'

/** Letters that get no outline (sparkles and glows). */
const NO_OUTLINE = new Set(['*'])

// ---------------------------------------------------------------------------
// Turning letters into an SVG
// ---------------------------------------------------------------------------

/** The grid as colours (null = see-through), with one empty pixel of space on every side for the outline. */
const toPixels = ({ rows, colors }) => {
  checkGridSize(rows)
  const pixels = Array.from({ length: rows.length + 2 }, () => Array(rows[0].length + 2).fill(null))
  rows.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter === '.') return
      if (!colors[letter]) throw new Error(`No colour for "${letter}"`)
      pixels[y + 1][x + 1] = { color: colors[letter], outlined: !NO_OUTLINE.has(letter) }
    })
  })
  return pixels
}

/** Every picture is 16 x 16, so a typo can't skew it. */
const checkGridSize = (rows) => {
  const bad = rows.findIndex((row) => row.length !== 16)
  if (rows.length !== 16 || bad !== -1) throw new Error(`Picture must be 16 x 16 (row ${bad} is ${rows[bad]?.length} wide, ${rows.length} rows)`)
}

/** Fills every empty pixel next to (above, below, left or right of) a drawn pixel with the outline colour. */
const addOutline = (pixels) => {
  const near = (x, y) => pixels[y]?.[x]?.outlined
  return pixels.map((row, y) =>
    row.map((pixel, x) => pixel ?? (near(x - 1, y) || near(x + 1, y) || near(x, y - 1) || near(x, y + 1) ? { color: OUTLINE } : null)),
  )
}

/** One <rect> for each run of same-coloured pixels in a row, to keep the file small. */
const toSvg = (pixels) => {
  const rects = []
  pixels.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const color = row[x]?.color
      let end = x + 1
      while (color && row[end]?.color === color) end++
      if (color) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${color}"/>`)
      x = end
    }
  })
  const width = pixels[0].length
  const height = pixels.length
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects.join('')}</svg>\n`
}

/** Draws the grid tiles into public/art/tiles/<id>.svg, edge to edge with no outline. */
const drawTiles = (tiles) => {
  mkdirSync(join(OUT_DIR, 'tiles'), { recursive: true })
  for (const [id, { rows, colors }] of Object.entries(tiles)) {
    checkGridSize(rows)
    const pixels = rows.map((row) => [...row].map((letter) => ({ color: colors[letter] })))
    writeFileSync(join(OUT_DIR, 'tiles', `${id}.svg`), toSvg(pixels))
  }
}

/** Draws every picture in a group into public/art/<folder>/<id>.svg. */
const drawAll = (folder, pictures) => {
  mkdirSync(join(OUT_DIR, folder), { recursive: true })
  for (const [id, picture] of Object.entries(pictures)) {
    writeFileSync(join(OUT_DIR, folder, `${id}.svg`), toSvg(addOutline(toPixels(picture))))
  }
}

drawAll('spells', SPELLS)
drawAll('items', ITEMS)
drawTiles(TILES)
console.log('Drew', Object.keys(SPELLS).length, 'spells,', Object.keys(ITEMS).length, 'items and', Object.keys(TILES).length, 'grid tiles.')
