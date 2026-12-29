/**
 * Plate armor, drawn over the body in every hero pose. It's meant to look
 * bulky and heavy (n: "make the plate mail armor look more chunkier"):
 * - a big round great helm with a gold crest, a visor slit and a neck guard (gorget),
 * - a broad breastplate, wider than the body, with a raised ridge down the middle,
 *   gold trim at the neck and a skirt of overlapping hip plates (the fauld),
 * - big rounded shoulder plates (pauldrons) that stick out past the shoulders,
 * - thick arms with elbow plates and big gauntlets,
 * - thick legs with knee plates and broad steel boots (sabatons).
 *
 * Every plate is its own shape, so each gets its own shading and dark edge line
 * (see scripts/pixel-canvas.mjs), which is what makes the plates read as separate pieces.
 *
 * Each armor file exports `id` (the armor's gear id) and `draw(canvas, pose, row, options)`.
 * `forHeroes` means heroes can wear it, so it also gets a hero sheet (hero-armor/<id>.png)
 * drawn with `{ headCover: false }`: no great helm, only the neck guard, so the hero's face and hair show.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 *
 * Tiers (`options.tier`): the plates' rims (the neck rim, the belt, the shoulder
 * plates' rims, the gorget's rim and the helm's crest and band) take the tier's
 * colour, Copper's too (they used to be gold on every plate). The buckle is the tier's
 * metal on Copper to Gold; on gem tiers it's steel with a gem in it, and small
 * gems are set into the breastplate's ridge and each shoulder plate.
 */
import { bend, joints, material, tintMat } from '../frame.mjs'
import { drawInBodyOrder } from './parts/layers.mjs'
import { buckleIn } from './parts/tierLook.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'plate-armor'
export const forHeroes = true

const STEEL = material('#b8c0cc')
// The front arm is a shade darker than the breastplate, so it shows up against it.
const FRONT_ARM = material('#8f99a8')
const BACK_LIMBS = tintMat(STEEL, -0.15)
const VISOR = material('#1b1f2a')
const EYE_GLINT = '#7dd3fc'
const SHINE = '#ffffff'

export const draw = (canvas, pose, row, options = {}) => {
  const { headCover = true } = options
  const tier = tierOf(options)
  const trim = edgeMaterial(tier)
  const j = joints(pose)
  drawInBodyOrder(pose, {
    backLeg: () => plateLeg(canvas, j.backHip, pose.feet[1], BACK_LIMBS),
    backArm: () => {
      plateArm(canvas, j.backShoulder, pose.back, BACK_LIMBS)
      pauldron(canvas, [j.backShoulder[0] - 2, j.backShoulder[1]], BACK_LIMBS, trim, tier)
    },
    chest: () => breastplate(canvas, pose.bob, trim, tier),
    frontLeg: () => plateLeg(canvas, j.frontHip, pose.feet[0], STEEL),
    frontArm: () => {
      plateArm(canvas, [j.frontShoulder[0], j.frontShoulder[1] + 2], pose.front, FRONT_ARM)
      // A little lighter than the breastplate, so it stands out in front of it.
      pauldron(canvas, [j.frontShoulder[0] + 2, j.frontShoulder[1]], tintMat(STEEL, 0.15), trim, tier)
    },
    head: () => (headCover ? greatHelm(canvas, j.head, trim) : openGorget(canvas, j.head, trim)),
  })
}

/** A flat colour (no light or shade side), for thin lines like the chest ridge. */
const flat = (color) => {
  return { base: color, light: color, shade: color, edge: color }
}

/**
 * The breastplate: wider than the body on each side, so it looks broad and
 * heavy, with a raised ridge down the middle catching the light, a rim at the
 * neck, a belt (both in `trim`, the tier's colour), and two overlapping hip plates under it.
 */
const breastplate = (canvas, bob, trim, tier) => {
  const y = (dy) => dy + bob
  // Hip plates first, so the breastplate's bottom edge overlaps them.
  canvas.polygon([[16, y(34)], [31, y(34)], [31, y(37)], [16, y(37)]], tintMat(STEEL, -0.1))
  canvas.polygon([[16.5, y(31)], [30.5, y(31)], [31, y(35)], [16, y(35)]], STEEL)
  // The chest: broad at the top, rounded in a little toward the belt.
  canvas.polygon([[16, y(22)], [31, y(22)], [32, y(25)], [31, y(32)], [16, y(32)], [15, y(25)]], STEEL)
  // The raised ridge down the middle: a light line beside a dark one.
  canvas.rect(24, y(24), 24, y(30), flat(STEEL.light), { edge: false })
  canvas.rect(25, y(24), 25, y(30), flat(STEEL.shade), { edge: false })
  // The rim at the neck, and the belt with a buckle (the tier's metal, or steel holding a gem on gem tiers).
  canvas.rect(18, y(22), 29, y(23), trim, { edge: false })
  canvas.rect(16, y(31), 31, y(32), trim, { edge: false })
  canvas.rect(23, y(31), 25, y(32), material(buckleIn(tier).light), { edge: false })
  setGems(canvas, [[24, y(31)], [24, y(27)]], tier)
  // A glint on the upper left of the chest.
  canvas.dots([[18, y(25)], [19, y(25)], [18, y(26)]], SHINE)
}

/** A big rounded shoulder plate with a second plate (a lame) peeking out under it, a rim in `trim`, and a gem on gem tiers. */
const pauldron = (canvas, [x, y], mat, trim, tier) => {
  canvas.ellipse(x, y + 4, 5, 2.5, tintMat(mat, -0.15))
  canvas.ellipse(x, y + 0.5, 6.5, 4.5, mat)
  canvas.rect(x - 4, y + 3, x + 3, y + 3, trim, { edge: false })
  canvas.dots([[x - 3, y - 2], [x - 2, y - 2], [x - 3, y - 1]], mat.light)
  setGems(canvas, [[x, y + 1]], tier)
}

/** A thick armored arm: a plate on the upper arm, an elbow plate, a forearm plate and a big gauntlet. */
const plateArm = (canvas, shoulder, hand, mat) => {
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.line(shoulder, elbow, 6, mat)
  canvas.line(elbow, hand, 5.5, mat)
  canvas.ellipse(elbow[0], elbow[1], 2.5, 2.5, tintMat(mat, 0.1))
  gauntlet(canvas, hand, mat)
}

/** A big steel glove, so the hand looks heavy, with a glint on its knuckles. */
const gauntlet = (canvas, [x, y], mat) => {
  canvas.ellipse(x, y, 3.5, 3.5, tintMat(mat, -0.08))
  canvas.dots([[Math.round(x) - 1, Math.round(y) - 2]], mat.light)
}

/** A thick armored leg: a thigh plate, a knee plate, a shin plate (greave) and a broad steel boot. */
const plateLeg = (canvas, hip, foot, mat) => {
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 6.5, mat)
  canvas.line(knee, [foot[0], foot[1] - 2], 6, mat)
  canvas.ellipse(knee[0] + 0.5, knee[1], 3, 2.5, tintMat(mat, 0.1))
  sabaton(canvas, foot, mat)
}

/** A broad steel boot, longer at the toe, with a darker sole. */
const sabaton = (canvas, [x, y], mat) => {
  canvas.polygon([[x - 3, y - 4], [x + 3, y - 4], [x + 5.5, y - 1], [x + 5.5, y + 1], [x - 3, y + 1]], mat)
  canvas.rect(x - 3, y, x + 5, y, tintMat(mat, -0.35), { edge: false })
}

/**
 * The great helm: a round dome bigger than the head, a crest along the top
 * (in `trim`), a dark visor slit with a glint of eyes, and a steel
 * neck guard (gorget) that sits on the shoulders.
 */
const greatHelm = (canvas, [hx, hy], trim) => {
  // The neck guard, under the dome.
  canvas.polygon([[hx - 8, hy + 7], [hx + 8, hy + 7], [hx + 9, hy + 11], [hx - 9, hy + 11]], tintMat(STEEL, -0.1))
  canvas.ellipse(hx, hy, 10.5, 10, STEEL)
  // The crest: a ridge over the top, front to back.
  canvas.polygon([[hx - 6, hy - 9], [hx - 1, hy - 13], [hx + 4, hy - 12], [hx + 2, hy - 9]], trim)
  // The visor slit, with two glints of eyes in the dark.
  canvas.rect(hx + 1, hy, hx + 10, hy + 1, VISOR, { edge: false })
  canvas.dots([[hx + 5, hy], [hx + 8, hy]], EYE_GLINT)
  // A band round the bottom rim of the dome.
  canvas.rect(hx - 9, hy + 6, hx + 9, hy + 6, trim, { edge: false })
  // A shine on the top left of the dome.
  canvas.dots([[hx - 6, hy - 6], [hx - 5, hy - 6], [hx - 6, hy - 5], [hx - 7, hy - 4]], SHINE)
}

/**
 * The neck guard (gorget) alone, for the heroes' plate (no helm): sat a little lower
 * than under the helm so it stops under the chin, with a rim (in `trim`) along its top.
 */
const openGorget = (canvas, [hx, hy], trim) => {
  canvas.polygon([[hx - 8, hy + 8.5], [hx + 8, hy + 8.5], [hx + 9.5, hy + 11], [hx - 9.5, hy + 11]], tintMat(STEEL, -0.1))
  canvas.rect(hx - 7, hy + 9, hx + 7, hy + 9, trim, { edge: false })
}
