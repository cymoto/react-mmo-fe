/**
 * Draws a shop picture for every amulet tier (copper up to red diamond, the money tiers
 * in src/config/money.ts) into public/art/gear/amulet-<tier>.svg.
 * Run it with:  node scripts/draw-amulet-art.mjs
 *
 * Each picture is a pendant hanging on a thin chain, 24 x 24 pixels:
 * - the four metal amulets (copper, bronze, silver, gold) are a round medallion of
 *   that metal with a raised middle, on a chain of the same metal;
 * - the fifteen gem amulets are that gem (the same colours as its money icon in
 *   public/art/money/, drawn by scripts/draw-money-art.mjs) set in a gold rim, on a gold chain.
 *
 * Amulets only have shop pictures: they don't show on the battle sprites.
 *
 * It uses the same shaded-shape canvas as the money and map icons (scripts/pixel-canvas.mjs).
 * To change an amulet, change its colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, tint } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'gear')
const SIZE = 24
const SHINE = '#ffffff'

/** The metals' colours (the same as the coin dots in src/ui/shared/money.css). */
const METALS = {
  copper: '#b4532a',
  bronze: '#c07a3a',
  silver: '#c9d1d6',
  gold: '#f5c542',
}

/** Each gem's base colour (the same as in scripts/draw-money-art.mjs). */
const GEMS = {
  onyx: '#3a3546',
  amethyst: '#8b3fd1',
  citrine: '#eea12a',
  garnet: '#8e1a2c',
  peridot: '#8aa32c',
  topaz: '#c9832a',
  aquamarine: '#7cc8dc',
  opal: '#e4e0da',
  tanzanite: '#5546c8',
  sapphire: '#1d48b8',
  emerald: '#1c9a50',
  ruby: '#d6213a',
  diamond: '#cdeefc',
  alexandrite: '#1aa69c',
  redDiamond: '#f2283c',
}

/** Where the pendant hangs: its centre and how big it is. */
const PENDANT = { x: 12, y: 15.5, radius: 6.5 }

// ---------------------------------------------------------------------------
// The parts
// ---------------------------------------------------------------------------

/**
 * The chain: two strands from the top corners down to the pendant's loop, every other
 * pixel lit so it reads as links. Drawn after the outline, so it stays one pixel thin.
 */
function chain(canvas, color) {
  const strands = [
    [[3, 0], [11, 8]],
    [[20, 0], [12, 8]],
  ]
  for (const [[x0, y0], [x1, y1]] of strands) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps)
      const y = Math.round(y0 + ((y1 - y0) * i) / steps)
      canvas.set(x, y, i % 2 === 0 ? tint(color, 0.3) : tint(color, -0.25))
    }
  }
}

/** The little loop (the "bail") that holds the pendant on the chain. */
function bail(canvas, color) {
  canvas.rect(11, 7, 12, 9, material(color))
}

/** A metal medallion: a disc of the metal with a raised middle and a shine. */
function medallion(canvas, metal) {
  canvas.ellipse(PENDANT.x, PENDANT.y, PENDANT.radius, PENDANT.radius, material(metal))
  canvas.ellipse(PENDANT.x, PENDANT.y, 3, 3, material(tint(metal, 0.2)))
  canvas.dots([[9, 12], [10, 12], [9, 13]], SHINE)
}

/** A gem in a gold rim: the rim first, then the stone inside it, then a shine. */
function setGem(canvas, id, color) {
  canvas.ellipse(PENDANT.x, PENDANT.y, PENDANT.radius, PENDANT.radius, material(METALS.gold))
  canvas.ellipse(PENDANT.x, PENDANT.y, 4.6, 4.6, material(color))
  gemExtras(canvas, id)
  canvas.dots([[10, 13], [11, 13], [10, 14]], SHINE)
}

/** What makes a few gems stand out, like on their money icons: opal's colour flecks, alexandrite's two colours. */
function gemExtras(canvas, id) {
  if (id === 'opal') {
    canvas.dots([[11, 16], [14, 14]], '#ff6b8a')
    canvas.dots([[13, 17], [10, 17]], '#4ad6a0')
    canvas.dots([[12, 15], [14, 17]], '#5aa8ff')
  }
  if (id === 'alexandrite') {
    for (let y = 12; y <= 19; y++) for (let x = 13; x <= 16; x++) if (((x + 0.5 - 12) / 4.6) ** 2 + ((y + 0.5 - 15.5) / 4.6) ** 2 <= 0.8) canvas.set(x, y, '#8d3cb4')
  }
}

/** A little four-pointed twinkle for the sparkly stones (diamond and red diamond). */
function twinkle(canvas, x, y) {
  canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], SHINE)
}

// ---------------------------------------------------------------------------
// Drawing them all
// ---------------------------------------------------------------------------

/** One amulet as an SVG: the pendant, the outline around it, then the chain and any twinkle on top. */
function amuletSvg(id) {
  const canvas = new Canvas(SIZE, SIZE)
  const metal = METALS[id] ?? METALS.gold
  bail(canvas, metal)
  if (METALS[id]) medallion(canvas, metal)
  else setGem(canvas, id, GEMS[id])
  canvas.outline()
  chain(canvas, metal)
  if (id === 'diamond' || id === 'redDiamond') twinkle(canvas, 18, 11)
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
const ids = [...Object.keys(METALS), ...Object.keys(GEMS)]
for (const id of ids) writeFileSync(join(OUT_DIR, `amulet-${id}.svg`), amuletSvg(id))
console.log('Drew', ids.length, 'amulets.')
