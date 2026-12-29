/**
 * Draws pictures the fight cards lay over the fighters, into public/art/effects/:
 * - shield-block.svg (18 x 22): a held-up shield, front on. The fight card
 *   (src/ui/battle/fightCard/ShieldBlock.tsx) raises it in front of the defender on every
 *   arrow they parry. It matches the lance-and-shield's shield: blue with a teal
 *   cross and a gold rim.
 * - aim-tree.svg (10 x 34): a tall, narrow tree. The aiming card (AimCard.tsx)
 *   stands it in front of a quarter of a target in a forest.
 * Run it with:  node scripts/draw-card-effects.mjs
 *
 * Each row below is one row of pixels, one letter per pixel (a dot is see-through):
 *   o outline, g gold rim, G gold shine, b blue, B light blue, d dark blue, t teal cross, T light teal, w white glint,
 *   l leaf, L light leaf, k dark leaf, r bark, R dark bark.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'effects')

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
  l: '#2f7d3a',
  L: '#4fa857',
  k: '#1d5428',
  r: '#7a5230',
  R: '#5a3a20',
}

const SHIELD = [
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

const TREE = [
  '...oooo...',
  '..oLLLlo..',
  '.oLLLllko.',
  '.oLLlllko.',
  'oLLLlllkko',
  'oLLllllkko',
  'oLlllllkko',
  '.oLlllkko.',
  'oLLLlllkko',
  'oLLlllllko',
  'oLlllllkko',
  'oLlllllkko',
  '.okllkkko.',
  'oLLlllllko',
  'oLLlllllko',
  'oLllllllko',
  'oLlllllkko',
  'oklllkkkko',
  '.okkkkkko.',
  '..oorRoo..',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '...orRo...',
  '..orrRRo..',
  '..orrRRo..',
  '.orrrRRRo.',
  '.oooooooo.',
  '..........',
]

/** One 1 x 1 square per coloured pixel of the picture. */
const pixels = (rows) => {
  const rects = []
  rows.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter in COLOURS) rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${COLOURS[letter]}"/>`)
    })
  })
  return rects.join('')
}

/** Writes one picture as public/art/effects/<name>.svg. */
const write = (name, rows) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" preserveAspectRatio="none">${pixels(rows)}</svg>\n`
  const file = join(OUT_DIR, `${name}.svg`)
  writeFileSync(file, svg)
  console.log(`Wrote ${file}`)
}

mkdirSync(OUT_DIR, { recursive: true })
write('shield-block', SHIELD)
write('aim-tree', TREE)
