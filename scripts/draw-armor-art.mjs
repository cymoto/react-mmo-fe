/**
 * Draws the armor pictures (public/art/gear/<armor id>.svg) as chibi anime
 * figures: a big helmet or hood on a small body, 72 x 84 pixels.
 * Run it with:  node scripts/draw-armor-art.mjs
 * (Weapons are drawn by scripts/draw-weapon-art.mjs, and spells by
 * scripts/draw-gear-art.mjs. The canvas and shading are in scripts/pixel-canvas.mjs.)
 *
 * How it works:
 * - A Canvas is a grid of pixels. Each part of the figure (a helmet dome, an
 *   arm, a boot) is a shape (ellipse, polygon or thick line) painted onto it.
 * - Each part is shaded on its own: light comes from the top left, so the
 *   top-left of a part is lighter and the bottom-right is darker, and its edge
 *   gets a darker line. That's what makes the parts read as separate pieces.
 * - At the end, a dark outline goes around the whole figure.
 * - Helmets hide the face. Hoods are dark inside with two glinting anime
 *   eyes, so no face (and no gender) shows.
 *
 * To change a picture, change its shapes or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Canvas, material, SHADOW, tint } from './pixel-canvas.mjs'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art', 'gear')
const WIDTH = 72
const HEIGHT = 84

// ---------------------------------------------------------------------------
// Bodies (drawn first, so the big head overlaps the neck)
// ---------------------------------------------------------------------------

/**
 * A suit: round shoulder plates, arms with gauntlets, a chest plate with a
 * trim stripe and a gem, a belt with a buckle, short legs with knee plates, and boots.
 */
function drawSuitBody(canvas, look) {
  const { main, trim, boots = look.main } = look
  // Legs and boots.
  for (const side of [-1, 1]) {
    const x = 36 + side * 6
    canvas.rect(x - 4, 64, x + 3, 75, main)
    canvas.ellipse(x - 0.5, 69, 4.5, 3, trim)
    canvas.polygon([[x - 6, 74], [x + 5, 74], [x + 6 + side * 1.5, 82], [x - 7 + side * 1.5, 82]], boots)
  }
  // Arms behind the shoulders, then gauntlets.
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 15, 50], [36 + side * 18, 64], 8, main)
    canvas.ellipse(36 + side * 18.5, 66, 5, 4.5, trim)
  }
  // Chest plate, its trim stripe and gem, and the belt.
  canvas.polygon([[24, 46], [48, 46], [46, 64], [26, 64]], main)
  canvas.rect(34, 47, 37, 60, trim)
  canvas.ellipse(35.5, 52, 2.5, 2.5, material(look.gem), { edge: false })
  canvas.dots([[34, 51]], '#ffffff')
  canvas.rect(25, 60, 46, 64, trim)
  canvas.rect(33, 60, 38, 64, material(tint(trim.base, 0.3)))
  // Round shoulder plates on top.
  for (const side of [-1, 1]) {
    canvas.ellipse(36 + side * 14, 49, 8, 6.5, main)
    canvas.rect(36 + side * 14 - 6, 53, 36 + side * 14 + 5, 54, trim, { edge: false })
  }
}

/**
 * A robe: wide sleeves with dark openings (no hands show), a long skirt that
 * widens to the floor with fold lines, a stripe down the front, a trimmed hem and small shoes.
 */
function drawRobeBody(canvas, look) {
  const { main, trim } = look
  canvas.polygon([[22, 46], [50, 46], [57, 80], [15, 80]], main)
  // Folds: darker lines running down the skirt.
  for (const x of [24, 30, 42, 48]) canvas.line([x + (x < 36 ? 1 : -1) * 2, 60], [x + (x < 36 ? -1 : 1) * 2, 79], 1.2, { ...main, edge: main.shade, light: main.shade, base: main.shade }, { edge: false })
  canvas.rect(33, 46, 38, 80, trim)
  canvas.rect(15, 77, 56, 80, trim)
  canvas.ellipse(35.5, 55, 2.5, 2.5, material(look.gem), { edge: false })
  canvas.dots([[34, 54]], '#ffffff')
  // Sleeves: wide at the cuff, with a dark opening.
  for (const side of [-1, 1]) {
    const cuff = 36 + side * 19
    canvas.polygon([[36 + side * 9, 46], [36 + side * 15, 46], [cuff + side * 5, 66], [cuff - side * 6, 66]], main)
    canvas.rect(Math.min(cuff - side * 6, cuff + side * 5), 64, Math.max(cuff - side * 6, cuff + side * 5) - 1, 66, trim, { edge: false })
    canvas.ellipse(cuff - side * 0.5, 67.5, 4.5, 2, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  }
  // Shoes peeking out under the hem.
  for (const side of [-1, 1]) canvas.ellipse(36 + side * 7, 81.5, 4, 2, material('#2a2430'))
}

// ---------------------------------------------------------------------------
// Heads (drawn last, big, in front of the neck)
// ---------------------------------------------------------------------------

/** A rounded great helm: a gold ridge, a red plume sweeping back, and a visor slit with glinting eyes. */
function drawPlateHelm(canvas, look) {
  const plume = material('#d83a3a')
  canvas.line([36, 8], [52, 4], 6, plume)
  canvas.line([50, 4], [60, 12], 5, plume)
  canvas.line([58, 11], [62, 22], 4, plume)
  canvas.ellipse(36, 26, 21, 20, look.main)
  canvas.rect(34, 6, 37, 24, look.trim)
  canvas.rect(16, 25, 55, 33, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  canvas.eyes(36, 27, 7, look.eyes)
  canvas.rect(34, 34, 37, 44, look.trim)
  // Gold cheek guards along the bottom rim.
  for (const side of [-1, 1]) canvas.line([36 + side * 9, 43], [36 + side * 18, 36], 2, look.trim, { edge: false })
  shine(canvas, 22, 13)
}

/** A round helmet with a brim and nose guard, over a mail hood that hangs to the shoulders. */
function drawChainHelm(canvas, look) {
  // The mail hood: a checked ring pattern, two pixels per ring.
  canvas.ellipse(36, 30, 21, 19, look.main, { flat: true })
  ringPattern(canvas, 15, 11, 57, 49, look.main.shade)
  canvas.ellipse(36, 30, 12, 11, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  canvas.eyes(36, 28, 6, look.eyes)
  // The helmet: a dome cut off by a brim, with a nose guard down the middle.
  canvas.polygon(arcPoints(36, 22, 19, 17, Math.PI, 2 * Math.PI), look.steel)
  canvas.rect(15, 20, 56, 24, look.trim)
  canvas.rect(34, 24, 37, 36, look.steel)
  shine(canvas, 24, 10)
}

/** A closed leather helmet: round goggles with shining glass on a strap, and a face guard. */
function drawLeatherHelm(canvas, look) {
  canvas.ellipse(36, 26, 20, 20, look.main)
  canvas.rect(16, 23, 55, 27, look.trim)
  for (const side of [-1, 1]) {
    canvas.ellipse(36 + side * 9, 25, 6.5, 6, material('#6a6f7a'))
    canvas.ellipse(36 + side * 9, 25, 4.5, 4, material('#7dd3fc'), { edge: false })
    canvas.dots([[36 + side * 9 - 3, 23], [36 + side * 9 - 2, 22], [36 + side * 9 - 2, 23]], '#f0fffc')
  }
  canvas.polygon([[20, 34], [52, 34], [48, 44], [24, 44]], material(tint(look.main.base, -0.1)))
  shine(canvas, 22, 12)
}

/** A big pointed hood with a dark inside, glinting eyes, and a collar clasp. */
function drawHood(canvas, look, { visor = false } = {}) {
  canvas.polygon([[36, 2], [48, 10], [56, 26], [54, 42], [18, 42], [16, 26], [24, 10]], look.main)
  canvas.ellipse(36, 30, 13, 12, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  if (visor) canvas.rect(26, 28, 45, 30, look.trim, { edge: false })
  else canvas.eyes(36, 27, 6, look.eyes)
  canvas.polygon([[18, 40], [54, 40], [50, 47], [22, 47]], look.trim)
  canvas.ellipse(35.5, 44, 2.5, 2.5, material(look.gem), { edge: false })
  shine(canvas, 26, 9)
}

/** A short white glint on the top left of a helmet or hood. */
function shine(canvas, x, y) {
  canvas.dots([[x, y], [x + 1, y], [x - 1, y + 1], [x, y + 1], [x - 1, y + 2]], '#ffffff')
}

/** Points along part of an ellipse (for half domes). */
function arcPoints(cx, cy, rx, ry, from, to) {
  const points = []
  for (let i = 0; i <= 24; i++) {
    const angle = from + ((to - from) * i) / 24
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)])
  }
  return points
}

/** Darkens every other 2 x 2 block of the figure inside a box, so chain mail looks like rings. */
function ringPattern(canvas, x0, y0, x1, y1, color) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const filled = canvas.pixels[y]?.[x]
      if (filled && (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0) canvas.set(x, y, color)
    }
  }
}

// ---------------------------------------------------------------------------
// The eight armors
// ---------------------------------------------------------------------------

/** The colours one armor uses. */
function look(main, trim, { eyes = '#e8f4ff', gem = '#5eead4', steel = main } = {}) {
  return { main: material(main), trim: material(trim), steel: material(steel), eyes, gem }
}

const ARMOR = {
  'padded-vest': { body: drawSuitBody, head: drawHood, look: look('#d8c8a4', '#7a5a3a', { gem: '#b07646' }) },
  'mage-robe': { body: drawRobeBody, head: drawHood, look: look('#5a48b0', '#e2b848', { eyes: '#f8d848', gem: '#c084fc' }) },
  'cleric-robes': { body: drawRobeBody, head: drawHood, look: look('#e8ebf3', '#e2b848', { eyes: '#7dd3fc', gem: '#60a5fa' }) },
  'scholar-robes': { body: drawRobeBody, head: drawHood, look: look('#8a6a48', '#5eead4', { eyes: '#5eead4' }) },
  'combat-suit': {
    body: drawSuitBody,
    head: (canvas, l) => drawHood(canvas, l, { visor: true }),
    look: look('#363d4a', '#5eead4'),
  },
  'leather-armor': { body: drawSuitBody, head: drawLeatherHelm, look: look('#a86a3c', '#5a3620', { gem: '#e2b848' }) },
  'chain-mail': { body: drawSuitBody, head: drawChainHelm, look: look('#aab2c4', '#6a7080', { steel: '#cfd5e2', gem: '#60a5fa' }) },
  'plate-armor': { body: drawSuitBody, head: drawPlateHelm, look: look('#eef0f6', '#e2b848', { eyes: '#7dd3fc', gem: '#4a78c8' }) },
}

/** Draws one armor: body, then head, then the outline around it all. */
function drawArmor({ body, head, look }) {
  const canvas = new Canvas(WIDTH, HEIGHT)
  body(canvas, look)
  head(canvas, look)
  canvas.outline()
  return canvas.toSvg()
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [id, armor] of Object.entries(ARMOR)) writeFileSync(join(OUT_DIR, `${id}.svg`), drawArmor(armor))
console.log('Drew', Object.keys(ARMOR).length, 'armor pictures at', `${WIDTH} x ${HEIGHT}.`)
