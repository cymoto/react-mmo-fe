/**
 * Draws a shop picture for every amulet tier (copper up to red diamond, the money tiers
 * in src/config/money.ts) into public/art/gear/amulet-<tier>.svg.
 * Run it with:  node scripts/draw-amulet-art.mjs
 *
 * n's tier art plan: an amulet is a plain chain with the tier's metal or gem as the
 * pendant. So every amulet has the same chain, and only the pendant changes:
 * - the chain and the little loop that holds the pendant are one plain dark steel
 *   for every tier;
 * - the four metal amulets (copper, bronze, silver, gold) hang a round medallion of
 *   that metal, with a raised middle;
 * - the fifteen gem amulets hang that gem in a thin dark steel rim (the same steel as
 *   the chain, so the gem's colour is the only thing that changes).
 * The tier colours come from scripts/tier-art/tierPalette.mjs, shared by every tier art
 * script (the same colours as the game's tier buttons and money icons).
 *
 * Each picture is 24 x 24 pixels. Amulets only have shop pictures: they don't show on
 * the battle sprites.
 *
 * It uses the same shaded-shape canvas as the money and map icons (scripts/pixel-canvas.mjs).
 * To change an amulet, change it here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, tint } from './pixel-canvas.mjs'
import { TIER_COLORS, TIER_IDS, isGemTier } from './tier-art/tierPalette.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'gear')
const SIZE = 24
const SHINE = '#ffffff'

/** The one plain chain colour every amulet shares (a guess: dark steel). */
const CHAIN_STEEL = '#6b7686'

/** Where the pendant hangs: its centre and how big it is. */
const PENDANT = { x: 12, y: 15.5, radius: 6.5 }

/** How big a gem is inside its steel rim (the rim is the space between this and PENDANT.radius). */
const GEM_RADIUS = 5.3

// ---------------------------------------------------------------------------
// The chain (the same on every amulet)
// ---------------------------------------------------------------------------

/**
 * The chain: two strands from the top corners down to the pendant's loop, every other
 * pixel lit so it reads as links. Drawn after the outline, so it stays one pixel thin.
 */
const chain = (canvas) => {
  const strands = [
    [[3, 0], [11, 8]],
    [[20, 0], [12, 8]],
  ]
  for (const [start, end] of strands) chainStrand(canvas, start, end)
}

/** One strand of links from one point to another: light and dark pixels in turn. */
const chainStrand = (canvas, [x0, y0], [x1, y1]) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps)
    const y = Math.round(y0 + ((y1 - y0) * i) / steps)
    canvas.set(x, y, i % 2 === 0 ? tint(CHAIN_STEEL, 0.3) : tint(CHAIN_STEEL, -0.25))
  }
}

/** The little loop (the "bail") that holds the pendant on the chain, in the chain's steel. */
const bail = (canvas) => {
  canvas.rect(11, 7, 12, 9, material(CHAIN_STEEL))
}

// ---------------------------------------------------------------------------
// The pendants (the only part that changes by tier)
// ---------------------------------------------------------------------------

/** A metal medallion: a disc of the tier's metal with a raised middle and a shine. */
const medallion = (canvas, metal) => {
  canvas.ellipse(PENDANT.x, PENDANT.y, PENDANT.radius, PENDANT.radius, material(metal))
  canvas.ellipse(PENDANT.x, PENDANT.y, 3, 3, material(tint(metal, 0.2)))
  canvas.dots([[9, 12], [10, 12], [9, 13]], SHINE)
}

/** A gem in a thin steel rim: the rim first, then the stone inside it, then a shine. */
const setGem = (canvas, tier, color) => {
  canvas.ellipse(PENDANT.x, PENDANT.y, PENDANT.radius, PENDANT.radius, material(CHAIN_STEEL))
  canvas.ellipse(PENDANT.x, PENDANT.y, GEM_RADIUS, GEM_RADIUS, material(color))
  gemExtras(canvas, tier)
  canvas.dots([[10, 13], [11, 13], [10, 14]], SHINE)
}

/** What makes a few gems stand out, like on their money icons: opal's colour flecks, alexandrite's two colours. */
const gemExtras = (canvas, tier) => {
  if (tier === 'opal') opalFlecks(canvas)
  if (tier === 'alexandrite') alexandriteRightHalf(canvas)
}

/** Opal's little flecks of pink, green and blue fire. */
const opalFlecks = (canvas) => {
  canvas.dots([[11, 16], [14, 14]], '#ff6b8a')
  canvas.dots([[13, 17], [10, 17]], '#4ad6a0')
  canvas.dots([[12, 15], [14, 17]], '#5aa8ff')
}

/** Alexandrite changes colour, so the right part of the stone is purple instead of teal. */
const alexandriteRightHalf = (canvas) => {
  const insideStone = (x, y) => ((x + 0.5 - PENDANT.x) / GEM_RADIUS) ** 2 + ((y + 0.5 - PENDANT.y) / GEM_RADIUS) ** 2 <= 0.8
  for (let y = 11; y <= 20; y++) {
    for (let x = 13; x <= 17; x++) if (insideStone(x, y)) canvas.set(x, y, '#8d3cb4')
  }
}

/** A little four-pointed twinkle for the sparkly stones (diamond and red diamond). */
const twinkle = (canvas, x, y) => {
  canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], SHINE)
}

// ---------------------------------------------------------------------------
// Drawing them all
// ---------------------------------------------------------------------------

/** One amulet as an SVG: the loop and pendant, the outline around them, then the chain on top. */
const amuletSvg = (tier) => {
  const canvas = new Canvas(SIZE, SIZE)
  bail(canvas)
  if (isGemTier(tier)) setGem(canvas, tier, TIER_COLORS[tier])
  else medallion(canvas, TIER_COLORS[tier])
  canvas.outline()
  chain(canvas)
  // The twinkle sits on top of the outline, so it's drawn last.
  if (tier === 'diamond' || tier === 'redDiamond') twinkle(canvas, 18, 11)
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const tier of TIER_IDS) writeFileSync(join(OUT_DIR, `amulet-${tier}.svg`), amuletSvg(tier))
console.log('Drew', TIER_IDS.length, 'amulets.')
