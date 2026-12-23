/**
 * Draws the shield picture for the parry block (a held-up shield, front on),
 * 18 x 22 pixels, into public/art/effects/shield-block.svg. The fight card
 * (src/ui/battle/ShieldBlock.tsx) raises it in front of the defender on every
 * arrow they parry. It matches the lance-and-shield's shield: blue with a teal
 * cross and a gold rim.
 * Run it with:  node scripts/draw-block-art.mjs
 *
 * Each row below is one row of pixels, one letter per pixel (a dot is see-through):
 *   o outline, g gold rim, G gold shine, b blue, B light blue, d dark blue, t teal cross, T light teal, w white glint.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'effects', 'shield-block.svg')

const COLOURS = {
  o: '#1b1f2a',
  g: '#c99a2e',
  G: '#f3d36b',
  b: '#2c4f9e',
  B: '#4a74c9',
  d: '#1f3a78',
  t: '#3fd1b5',
  T: '#9af5e2',
  w: '#ffffff',
}

const ROWS = [
  '..oooooooooooooo..',
  '.oGGGGGGGGGGGGGgo.',
  'oGgggggggggggggggo',
  'oGgBBBBBBtBBBbbbgo',
  'oGBwwBBBBtBBBbbbgo',
  'oGBwBBBBBTbbbbbbgo',
  'oGBBBBBBBtbbbbbdgo',
  'oGBBBBBBBtbbbbbdgo',
  'oGttttttTTtttttdgo',
  'oGTTTTTTTTTTTTTdgo',
  'oGBBBBBBBtbbbbbdgo',
  'oGBBBBBBBtbbbbbdgo',
  'oGbBBBBBBtbbbbddgo',
  '.oGbBBBBBtbbbbdgo.',
  '.oGbbBBBBtbbbddgo.',
  '..oGbbBBBtbbbdgo..',
  '..oGbbbBBtbbddgo..',
  '...oGbbbBtbddgo...',
  '....oGbbbtddgo....',
  '.....oGbbtdgo.....',
  '......oGgggo......',
  '.......oooo.......',
]

/** One 1 x 1 square per coloured pixel. */
function pixels() {
  const rects = []
  ROWS.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter in COLOURS) rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${COLOURS[letter]}"/>`)
    })
  })
  return rects.join('')
}

const width = ROWS[0].length
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${ROWS.length}" shape-rendering="crispEdges">${pixels()}</svg>\n`
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, svg)
console.log(`Wrote ${OUT}`)
