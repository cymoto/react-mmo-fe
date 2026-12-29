/**
 * Armor bodies: the small body under the big head (drawn first, so the head
 * overlaps the neck). Each takes the canvas and the armor's look (its colours).
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'
import { smallGems } from './details.mjs'

/**
 * The tier parts a look may carry (all optional; with none the armor looks as it always has).
 * They're set by scripts/armor-art/tierLooks.mjs for the armory's tiers:
 * - rim: the trim stripes and belt that take the tier's colour (otherwise the armor's own trim).
 * - buckle: the belt buckle (otherwise a lighter shade of the trim).
 * - studs: metal studs on leather shoulder pads (otherwise none).
 * - gems: the small gems set in on gem tiers (otherwise none).
 */

/** The belt buckle's material: the tier's buckle if it has one, else the trim made lighter by `amount`. */
const buckleOf = (look, amount) => {
  return look.buckle ?? material(tint(look.trim.base, amount))
}

/** Two metal studs on each shoulder pad, for leather armor (only when the look has studs). */
const shoulderStuds = (canvas, studs) => {
  if (!studs) return
  for (const side of [-1, 1]) {
    const x = 36 + side * 14
    canvas.dots([[x - 3, 49], [x + 2, 49]], studs.light)
    canvas.dots([[x - 3, 50], [x + 2, 50]], studs.shade)
  }
}

/**
 * A suit: round shoulder plates, arms with gauntlets, a chest plate with a
 * trim stripe and a gem, a belt with a buckle, short legs with knee plates, and boots.
 */
export const drawSuitBody = (canvas, look) => {
  const { main, trim, boots = look.main } = look
  const rim = look.rim ?? trim
  // Back to front: legs and boots, arms behind the shoulders, the chest, then the shoulder plates on top.
  drawSuitLegs(canvas, main, trim, boots)
  drawSuitArms(canvas, main, trim)
  drawSuitChest(canvas, look, main, rim)
  // Round shoulder plates on top (with a rim stripe, and studs on leather).
  for (const side of [-1, 1]) {
    canvas.ellipse(36 + side * 14, 49, 8, 6.5, main)
    canvas.rect(36 + side * 14 - 6, 53, 36 + side * 14 + 5, 54, rim, { edge: false })
  }
  shoulderStuds(canvas, look.studs)
  // Gem tiers: a small gem on each shoulder plate, one each side of the buckle, and one in the buckle.
  smallGems(canvas, look.gems, [[21, 47], [50, 47], [28, 61], [42, 61], [35, 61]])
}

/** A suit's short legs with knee plates, and its boots. */
const drawSuitLegs = (canvas, main, trim, boots) => {
  for (const side of [-1, 1]) {
    const x = 36 + side * 6
    canvas.rect(x - 4, 64, x + 3, 75, main)
    canvas.ellipse(x - 0.5, 69, 4.5, 3, trim)
    canvas.polygon([[x - 6, 74], [x + 5, 74], [x + 6 + side * 1.5, 82], [x - 7 + side * 1.5, 82]], boots)
  }
}

/** A suit's arms (drawn before the shoulders, so they sit behind them), then gauntlets. */
const drawSuitArms = (canvas, main, trim) => {
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 15, 50], [36 + side * 18, 64], 8, main)
    canvas.ellipse(36 + side * 18.5, 66, 5, 4.5, trim)
  }
}

/** A suit's chest plate, its trim stripe and gem, and the belt with its buckle. */
const drawSuitChest = (canvas, look, main, rim) => {
  canvas.polygon([[24, 46], [48, 46], [46, 64], [26, 64]], main)
  canvas.rect(34, 47, 37, 60, rim)
  canvas.ellipse(35.5, 52, 2.5, 2.5, material(look.gem), { edge: false })
  canvas.dots([[34, 51]], '#ffffff')
  canvas.rect(25, 60, 46, 64, rim)
  canvas.rect(33, 60, 38, 64, buckleOf(look, 0.3))
}

/**
 * Plate armor's body, drawn bulky and heavy (n: "make the plate mail armor look
 * more chunkier"): big round shoulder plates (pauldrons) in two layers that stick
 * out past the body, a broad breastplate with a ridge down the middle, a skirt of
 * hip plates, thick arms with elbow plates and big gauntlets, thick legs with
 * knee plates, and broad steel boots.
 */
export const drawPlateBody = (canvas, look) => {
  // Two more shades of the armor's colour, for the plates that sit behind and in front.
  const plate = { ...look, darker: material(tint(look.main.base, -0.12)), lighter: material(tint(look.main.base, 0.1)) }
  // Drawn back to front, so each part covers the one before it.
  plateLegs(canvas, plate)
  plateArms(canvas, plate)
  plateSkirt(canvas, plate)
  breastplate(canvas, plate)
  plateBelt(canvas, plate)
  pauldrons(canvas, plate)
  // Gem tiers: a small gem on each pauldron, each knee plate and in the buckle.
  smallGems(canvas, look.gems, [[21, 46], [51, 46], [28, 68], [42, 68], [35, 59]])
}

/** Thick legs (greaves), knee plates with a gold rim, and broad boots (sabatons). */
const plateLegs = (canvas, { main, trim, darker, lighter }) => {
  for (const side of [-1, 1]) {
    const x = 36 + side * 7
    canvas.rect(x - 5, 62, x + 4, 76, main)
    canvas.ellipse(x - 0.5, 69, 6, 3.5, lighter)
    canvas.rect(x - 4, 71, x + 3, 71, trim, { edge: false })
    canvas.polygon([[x - 7, 75], [x + 6, 75], [x + 7 + side * 2, 82], [x - 8 + side * 2, 82]], darker)
  }
}

/** Thick arms behind the shoulders, elbow plates, then big gauntlets with gold cuffs. */
const plateArms = (canvas, { main, trim, darker, lighter }) => {
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 17, 50], [36 + side * 20, 63], 10, main)
    canvas.ellipse(36 + side * 18.5, 57, 5, 3.5, lighter)
    canvas.rect(36 + side * 20 - 5, 61, 36 + side * 20 + 4, 62, trim, { edge: false })
    canvas.ellipse(36 + side * 20.5, 67, 6.5, 5.5, darker)
    canvas.dots([[36 + side * 20.5 - 3, 64], [36 + side * 20.5 - 2, 64]], '#ffffff')
  }
}

/** The skirt of hip plates (the fauld): two overlapping bands under the belt. */
const plateSkirt = (canvas, { main, darker }) => {
  canvas.polygon([[21, 62], [51, 62], [52, 67], [20, 67]], darker)
  canvas.polygon([[22, 58], [50, 58], [51, 64], [21, 64]], main)
}

/** The broad breastplate: wider than the shoulders' gap, with a raised ridge down the middle and a gem. */
const breastplate = (canvas, { main, gem }) => {
  canvas.polygon([[21, 45], [51, 45], [54, 50], [51, 60], [21, 60], [18, 50]], main)
  canvas.line([35, 47], [35, 58], 1, { ...main, light: main.light, base: main.light, edge: main.light }, { edge: false })
  canvas.line([37, 47], [37, 58], 1, { ...main, light: main.shade, base: main.shade, edge: main.shade }, { edge: false })
  canvas.ellipse(36, 51, 2.5, 2.5, material(gem), { edge: false })
  canvas.dots([[35, 50]], '#ffffff')
  canvas.dots([[24, 49], [25, 49], [24, 50]], '#ffffff')
}

/** The gold belt and buckle. */
const plateBelt = (canvas, { trim }) => {
  canvas.rect(21, 58, 51, 61, trim)
  canvas.rect(33, 58, 38, 61, material(tint(trim.base, 0.3)))
}

/** Big round shoulder plates (pauldrons) on top: a lower plate peeking out, the main dome, a gold rim and a shine. */
const pauldrons = (canvas, { main, trim, darker }) => {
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
export const drawRobeBody = (canvas, look) => {
  const { main, trim } = look
  canvas.polygon([[22, 46], [50, 46], [57, 80], [15, 80]], main)
  // Folds: darker lines running down the skirt.
  for (const x of [24, 30, 42, 48]) canvas.line([x + (x < 36 ? 1 : -1) * 2, 60], [x + (x < 36 ? -1 : 1) * 2, 79], 1.2, { ...main, edge: main.shade, light: main.shade, base: main.shade }, { edge: false })
  canvas.rect(33, 46, 38, 80, trim)
  canvas.rect(15, 77, 56, 80, trim)
  // The clasp on the front stripe: the robe's own gem, or the tier's gem on gem tiers.
  canvas.ellipse(35.5, 55, 2.5, 2.5, material(look.gem), { edge: false })
  canvas.dots([[34, 54]], '#ffffff')
  // Gem tiers: small gems set along the hem and down the front stripe.
  smallGems(canvas, look.gems, [[19, 78], [26, 78], [45, 78], [52, 78], [35, 64], [35, 71]])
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
export const drawTightSuitBody = (canvas, look) => {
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
  canvas.rect(29, 60, 43, 62, look.rim ?? trim)
  canvas.rect(34, 60, 37, 62, buckleOf(look, 0.35))
  // Gem tiers: a small gem in the buckle and one each side of it on the belt.
  smallGems(canvas, look.gems, [[35, 60], [30, 60], [40, 60]])
}

/**
 * A bandit's patched leather jerkin over mismatched clothes: grey sleeves, dark
 * trousers, odd patches stitched on, a rope belt and scuffed boots.
 */
export const drawJerkinBody = (canvas, look) => {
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
export const drawWrapBody = (canvas, look) => {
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

/**
 * The pirate mercenary's bare, buff body (a troop outfit, see src/config/troopOutfits.ts):
 * a broad tanned chest with pecs and abs, big round shoulders, thick arms with leather
 * wrist wraps and fists, a crimson sash with its end hanging, baggy striped trousers and
 * tall black boots with folded cuffs. `look.main` is the skin, `look.trim` the sash.
 */
export const drawPirateBody = (canvas, look) => {
  const { main: skin, trim: sash } = look
  // Back to front: the legs, the arms behind the shoulders, the chest, the shoulders, then the sash.
  drawPirateLegs(canvas)
  drawPirateArms(canvas, skin)
  drawPirateChest(canvas, skin)
  // Big round shoulders on top.
  for (const side of [-1, 1]) canvas.ellipse(36 + side * 15, 48, 7, 5.5, skin)
  // The crimson sash, knotted at the side, its end hanging down over the trousers.
  canvas.rect(23, 59, 49, 63, sash)
  canvas.ellipse(44, 61, 3, 2.5, material(tint(sash.base, 0.15)))
  canvas.polygon([[42, 63], [46, 63], [48, 71], [44, 72]], material(tint(sash.base, -0.1)))
}

/** Baggy trouser legs, wider at the knee, with navy stripes down them, then tall black boots with folded cuffs. */
const drawPirateLegs = (canvas) => {
  const trousers = material('#e4d8bc')
  const stripe = material('#34467a')
  const boots = material('#2b2320')
  for (const side of [-1, 1]) {
    const x = 36 + side * 7
    canvas.polygon([[x - 5, 62], [x + 4, 62], [x + 5.5, 70], [x + 4, 75], [x - 5, 75], [x - 6.5, 70]], trousers)
    for (const sx of [x - 3, x, x + 3]) canvas.line([sx, 63], [sx, 74], 1, stripe, { edge: false })
    canvas.polygon([[x - 6, 73], [x + 5, 73], [x + 6 + side * 1.5, 82], [x - 7 + side * 1.5, 82]], boots)
    canvas.rect(x - 6, 73, x + 5, 74, material(tint(boots.base, 0.25)), { edge: false })
  }
}

/** Thick bare arms (behind the shoulders), with leather wraps at the wrists and big fists. */
const drawPirateArms = (canvas, skin) => {
  const wraps = material('#7a5636')
  for (const side of [-1, 1]) {
    canvas.line([36 + side * 15, 49], [36 + side * 19, 63], 10, skin)
    canvas.ellipse(36 + side * 17, 55, 3.5, 3, skin, { edge: false })
    canvas.rect(36 + side * 19 - 5, 62, 36 + side * 19 + 4, 64, wraps)
    canvas.ellipse(36 + side * 19.5, 67, 5, 4.5, skin)
  }
}

/** The broad bare chest: pecs, a split down the middle and two rows of abs. */
const drawPirateChest = (canvas, skin) => {
  const crease = { ...skin, light: skin.shade, base: skin.shade, edge: skin.shade }
  canvas.polygon([[20, 44], [52, 44], [50, 52], [47, 62], [25, 62], [22, 52]], skin)
  canvas.line([25, 52], [35, 53], 1, crease, { edge: false })
  canvas.line([37, 53], [47, 52], 1, crease, { edge: false })
  canvas.dots([[36, 46], [36, 47], [36, 48], [36, 49], [36, 50], [36, 51]], skin.shade)
  canvas.dots([[32, 55], [33, 55], [39, 55], [40, 55], [32, 58], [33, 58], [39, 58], [40, 58]], skin.shade)
  canvas.dots([[27, 47], [28, 47], [27, 48]], skin.light)
}
