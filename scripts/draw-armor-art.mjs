/**
 * Draws the armor pictures (public/art/gear/<armor id>.svg) as chibi anime
 * figures: a big helmet or hood on a small body, 72 x 84 pixels. It also draws
 * the bandits' own armor (public/art/bandit-armor/<id>.svg), which no player can own.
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

const ART_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art')
// Player armor goes in gear/ (the armory shows it); bandit armor, which is never sold, in bandit-armor/.
const OUT_DIR = join(ART_DIR, 'gear')
const BANDIT_OUT_DIR = join(ART_DIR, 'bandit-armor')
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
 * Plate armor's body, drawn bulky and heavy (n: "make the plate mail armor look
 * more chunkier"): big round shoulder plates (pauldrons) in two layers that stick
 * out past the body, a broad breastplate with a ridge down the middle, a skirt of
 * hip plates, thick arms with elbow plates and big gauntlets, thick legs with
 * knee plates, and broad steel boots.
 */
function drawPlateBody(canvas, look) {
  const { main, trim } = look
  const darker = material(tint(main.base, -0.12))
  const lighter = material(tint(main.base, 0.1))
  // Thick legs (greaves), knee plates with a gold rim, and broad boots (sabatons).
  for (const side of [-1, 1]) {
    const x = 36 + side * 7
    canvas.rect(x - 5, 62, x + 4, 76, main)
    canvas.ellipse(x - 0.5, 69, 6, 3.5, lighter)
    canvas.rect(x - 4, 71, x + 3, 71, trim, { edge: false })
    canvas.polygon([[x - 7, 75], [x + 6, 75], [x + 7 + side * 2, 82], [x - 8 + side * 2, 82]], darker)
  }
  // Thick arms behind the shoulders, elbow plates, then big gauntlets with gold cuffs.
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 17, 50], [36 + side * 20, 63], 10, main)
    canvas.ellipse(36 + side * 18.5, 57, 5, 3.5, lighter)
    canvas.rect(36 + side * 20 - 5, 61, 36 + side * 20 + 4, 62, trim, { edge: false })
    canvas.ellipse(36 + side * 20.5, 67, 6.5, 5.5, darker)
    canvas.dots([[36 + side * 20.5 - 3, 64], [36 + side * 20.5 - 2, 64]], '#ffffff')
  }
  // The skirt of hip plates (the fauld): two overlapping bands under the belt.
  canvas.polygon([[21, 62], [51, 62], [52, 67], [20, 67]], darker)
  canvas.polygon([[22, 58], [50, 58], [51, 64], [21, 64]], main)
  // The broad breastplate: wider than the shoulders' gap, with a raised ridge down the middle.
  canvas.polygon([[21, 45], [51, 45], [54, 50], [51, 60], [21, 60], [18, 50]], main)
  canvas.line([35, 47], [35, 58], 1, { ...main, light: main.light, base: main.light, edge: main.light }, { edge: false })
  canvas.line([37, 47], [37, 58], 1, { ...main, light: main.shade, base: main.shade, edge: main.shade }, { edge: false })
  canvas.ellipse(36, 51, 2.5, 2.5, material(look.gem), { edge: false })
  canvas.dots([[35, 50]], '#ffffff')
  canvas.dots([[24, 49], [25, 49], [24, 50]], '#ffffff')
  // The gold belt and buckle.
  canvas.rect(21, 58, 51, 61, trim)
  canvas.rect(33, 58, 38, 61, material(tint(trim.base, 0.3)))
  // Big round shoulder plates on top: a lower plate peeking out, the main dome, a gold rim and a shine.
  for (const side of [-1, 1]) {
    const x = 36 + side * 17
    canvas.ellipse(x + side, 54, 9, 4, darker)
    canvas.ellipse(x, 48, 11, 7.5, main)
    canvas.rect(x - 8, 52, x + 7, 53, trim, { edge: false })
    canvas.dots([[x - 6, 44], [x - 5, 44], [x - 6, 45]], '#ffffff')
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

/**
 * A tight-fitting suit (the combat suit): slim arms and legs with no shoulder plates,
 * seams down the chest and along the limbs, a thin belt, and snug gloves and boots.
 */
function drawTightSuitBody(canvas, look) {
  const { main, trim } = look
  const seam = { ...main, light: main.shade, base: main.shade, edge: main.shade }
  // Slim legs with a seam down each, and snug boots.
  for (const side of [-1, 1]) {
    const x = 36 + side * 5
    canvas.rect(x - 3, 63, x + 2, 75, main)
    canvas.line([x, 65], [x, 74], 1, seam, { edge: false })
    canvas.polygon([[x - 4, 74], [x + 3, 74], [x + 4 + side * 1.5, 82], [x - 5 + side * 1.5, 82]], trim)
  }
  // Slim arms close to the body, ending in gloves.
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 11, 48], [36 + side * 14, 64], 6, main)
    canvas.ellipse(36 + side * 14.5, 65.5, 3.5, 3.5, trim)
  }
  // A narrow chest that tapers to the waist, a seam down the front and two across, and a thin belt.
  canvas.polygon([[26, 45], [46, 45], [43, 64], [29, 64]], main)
  canvas.line([36, 46], [36, 60], 1, seam, { edge: false })
  for (const side of [-1, 1]) canvas.line([36 + side * 2, 50], [36 + side * 9, 47], 1, seam, { edge: false })
  canvas.rect(29, 60, 43, 62, trim)
  canvas.rect(34, 60, 37, 62, material(tint(trim.base, 0.35)))
}

/**
 * A bandit's patched leather jerkin over mismatched clothes: grey sleeves, dark
 * trousers, odd patches stitched on, a rope belt and scuffed boots.
 */
function drawJerkinBody(canvas, look) {
  const { main, trim } = look
  const sleeves = material('#7a8088')
  const trousers = material('#3e3a44')
  // Trousers and scuffed boots, one a little taller than the other.
  for (const side of [-1, 1]) {
    const x = 36 + side * 6
    canvas.rect(x - 4, 63, x + 3, 75, trousers)
    canvas.polygon([[x - 6, 73 + side], [x + 5, 73 + side], [x + 6 + side * 1.5, 82], [x - 7 + side * 1.5, 82]], trim)
  }
  // Grey shirt sleeves (not the jerkin's leather), and bare-knuckle wraps on the hands.
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 13, 49], [36 + side * 17, 64], 7, sleeves)
    canvas.ellipse(36 + side * 17.5, 66, 4, 4, material('#c8b89a'))
  }
  // The jerkin: a sleeveless leather vest with a ragged bottom edge.
  canvas.polygon([[23, 45], [49, 45], [48, 62], [44, 65], [40, 62], [36, 65], [32, 62], [28, 65], [24, 62]], main)
  // Patches of other cloth, stitched on.
  canvas.rect(27, 49, 32, 54, material('#6a7a4a'), { edge: false })
  canvas.rect(40, 54, 45, 58, material('#8a4a3a'), { edge: false })
  canvas.dots([[27, 48], [29, 48], [31, 48], [40, 53], [42, 53], [44, 53]], trim.edge)
  // A rope belt, knotted at the side.
  canvas.rect(25, 59, 47, 61, material('#c8a86a'))
  canvas.line([43, 61], [45, 66], 1.5, material('#c8a86a'), { edge: false })
}

/**
 * A bandit scout's ragged wrap: a loose tunic with a torn, jagged hem, brown leg
 * wraps, a quiver strap across the chest and cloth-wrapped hands.
 */
function drawWrapBody(canvas, look) {
  const { main, trim } = look
  const wraps = material('#8a6a48')
  // Legs in criss-crossed brown wraps, and soft boots.
  for (const side of [-1, 1]) {
    const x = 36 + side * 5
    canvas.rect(x - 3, 64, x + 2, 76, wraps)
    for (const y of [66, 69, 72]) canvas.line([x - 3, y], [x + 2, y + 2], 1, material(tint(wraps.base, -0.3)), { edge: false })
    canvas.polygon([[x - 4, 75], [x + 3, 75], [x + 4 + side, 82], [x - 5 + side, 82]], material('#4a3a2a'))
  }
  // Arms in the wrap's cloth, with wrapped hands.
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 12, 49], [36 + side * 16, 64], 7, main)
    canvas.ellipse(36 + side * 16.5, 66, 3.5, 3.5, wraps)
  }
  // The tunic, wider at the bottom, with a jagged torn hem.
  canvas.polygon([[25, 45], [47, 45], [50, 64], [47, 68], [44, 64], [41, 69], [38, 64], [35, 68], [32, 64], [29, 69], [26, 64], [22, 66]], main)
  // The quiver strap from shoulder to hip, with a buckle.
  canvas.line([44, 46], [28, 62], 2.5, trim, { edge: false })
  canvas.rect(35, 53, 37, 55, material('#b0a080'), { edge: false })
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

/**
 * A snug hood (the combat suit's): rounded and close to the head instead of pointed,
 * a dark opening with glinting eyes, and a wrap of the suit's trim round the neck.
 */
function drawSnugHood(canvas, look) {
  canvas.ellipse(36, 25, 19, 20, look.main)
  // A seam over the top of the hood, front to back.
  canvas.line([36, 6], [36, 16], 1, { ...look.main, light: look.main.shade, base: look.main.shade, edge: look.main.shade }, { edge: false })
  canvas.ellipse(36, 29, 12, 11, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  canvas.eyes(36, 26, 6, look.eyes)
  canvas.polygon([[22, 40], [50, 40], [47, 47], [25, 47]], look.trim)
  shine(canvas, 24, 11)
}

/** A bandit's red bandana: tied round the head with tails flying, a mask over the lower face, and a dark eye gap. */
function drawBandanaHead(canvas, look) {
  // The knot's two tails, flying out behind.
  canvas.line([16, 18], [6, 12], 4, look.main)
  canvas.line([16, 21], [7, 24], 3.5, look.main)
  canvas.ellipse(36, 26, 20, 19, look.main)
  // The eye gap between the head wrap and the face mask.
  canvas.rect(18, 23, 54, 30, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: look.main.edge })
  canvas.eyes(36, 24, 7, look.eyes)
  // White dots on the cloth, like an old bandana's print.
  canvas.dots([[28, 13], [40, 11], [46, 17], [24, 36], [36, 39], [46, 35]], tint(look.main.base, 0.55))
  canvas.polygon([[24, 41], [48, 41], [45, 47], [27, 47]], look.trim)
  shine(canvas, 24, 12)
}

/** A bandit scout's ragged hood: pointed like the others, with torn edges and a scarf pulled over the face. */
function drawRaggedHood(canvas, look) {
  drawHood(canvas, look)
  // Torn notches along the hood's bottom edge.
  for (const x of [20, 27, 45, 52]) canvas.polygon([[x - 2, 47], [x + 2, 47], [x, 44]], { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }, { edge: false })
  // The scarf over the mouth and nose, below the eyes.
  canvas.polygon([[24, 33], [48, 33], [46, 41], [26, 41]], look.trim)
  canvas.dots([[30, 36], [34, 37], [38, 36], [42, 37]], look.trim.shade)
}

/** A bandit brute's dented iron pot helm with rivets, over a dark face, and a shaggy fur collar. */
function drawPotHelmAndFur(canvas, look) {
  // The dark face under the helm.
  canvas.ellipse(36, 30, 15, 12, { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW })
  canvas.eyes(36, 28, 6, look.eyes)
  // The helm: a squat dome with a wide brim, and a dent on one side.
  canvas.polygon(arcPoints(36, 23, 18, 16, Math.PI, 2 * Math.PI), look.steel)
  canvas.ellipse(46, 15, 3, 2.5, material(tint(look.steel.base, -0.3)), { edge: false })
  canvas.rect(14, 21, 57, 25, material(tint(look.steel.base, -0.15)))
  canvas.dots([[18, 23], [26, 23], [36, 23], [46, 23], [54, 23]], tint(look.steel.base, 0.5))
  // The fur collar: shaggy lumps all round the neck.
  for (const x of [20, 27, 34, 41, 48]) canvas.ellipse(x + 2, 43, 5, 4.5, look.trim)
  shine(canvas, 24, 12)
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
// The eight armors, and the bandits' own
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
  // n: "the combat suit for players make it tight fitting brown but with a hood".
  'combat-suit': { body: drawTightSuitBody, head: drawSnugHood, look: look('#7a5234', '#4a3020') },
  'leather-armor': { body: drawSuitBody, head: drawLeatherHelm, look: look('#a86a3c', '#5a3620', { gem: '#e2b848' }) },
  'chain-mail': { body: drawSuitBody, head: drawChainHelm, look: look('#aab2c4', '#6a7080', { steel: '#cfd5e2', gem: '#60a5fa' }) },
  'plate-armor': { body: drawPlateBody, head: drawPlateHelm, look: look('#eef0f6', '#e2b848', { eyes: '#7dd3fc', gem: '#4a78c8' }) },
}

/**
 * The bandits' own armor (src/config/banditArmor.ts): rough, mismatched outlaw gear
 * that no player armor looks like, so bandits are never mistaken for heroes.
 */
const BANDIT_ARMOR = {
  // The bandana is red cloth, not the jerkin's leather (the same red as its sprite layer).
  'bandit-jerkin': {
    body: drawJerkinBody,
    head: (canvas, l) => drawBandanaHead(canvas, { ...l, main: material('#b83a32'), trim: material('#8a2a24') }),
    look: look('#8a5a32', '#3a2a20', { eyes: '#f0e0b0' }),
  },
  'bandit-scout-wrap': { body: drawWrapBody, head: drawRaggedHood, look: look('#4f6b3a', '#a89470', { eyes: '#e8f0a0', gem: '#8a6a48' }) },
  'bandit-scrap-mail': {
    body: drawSuitBody,
    head: drawPotHelmAndFur,
    look: look('#9a6a4a', '#6a5040', { steel: '#6a6a72', eyes: '#f08a5a', gem: '#b05a3a' }),
    rings: true,
  },
  // The old combat suit picture: dark, with teal seams and a glowing teal visor slit.
  'bandit-shadow-suit': {
    body: drawSuitBody,
    head: (canvas, l) => drawHood(canvas, l, { visor: true }),
    look: look('#363d4a', '#5eead4'),
  },
}

/** Draws one armor: body, then head, then the outline around it all. `rings` turns its mail into rings. */
function drawArmor({ body, head, look, rings = false }) {
  const canvas = new Canvas(WIDTH, HEIGHT)
  body(canvas, look)
  if (rings) ringPattern(canvas, 14, 44, 58, 82, look.main.shade)
  head(canvas, look)
  canvas.outline()
  return canvas.toSvg()
}

/** Writes each armor's picture into a folder. */
function drawAll(armors, folder) {
  mkdirSync(folder, { recursive: true })
  for (const [id, armor] of Object.entries(armors)) writeFileSync(join(folder, `${id}.svg`), drawArmor(armor))
}

drawAll(ARMOR, OUT_DIR)
drawAll(BANDIT_ARMOR, BANDIT_OUT_DIR)
console.log('Drew', Object.keys(ARMOR).length, 'armor and', Object.keys(BANDIT_ARMOR).length, 'bandit armor pictures at', `${WIDTH} x ${HEIGHT}.`)
