/**
 * Noelani's big dialogue portrait (public/art/portraits/noelani.png, 96 x 128): her head and
 * shoulders down to her bare midriff, for the story scenes' text box (JRPG style).
 *
 * - Drawn facing right, turned three quarters toward us. The dialogue screen mirrors it when she
 *   stands on the right (src/sprites/dialoguePortraits.ts), so she always looks in toward the middle.
 * - n's look: long blue hair, a sleeveless red crop top, two pistols. One pistol is held up beside
 *   her face, barrel up, the other low at her side. Her baggy white pants are below the frame.
 * - Unlike the little battle sprites, the portrait has anime eyes: at this size a face needs them.
 * - Colours come from scripts/sprites/unique/parts/noelaniLook.mjs, the same as her sprite sheet.
 *
 * scripts/draw-portrait-art.mjs finds every file in this folder by itself: export `id`, `width`,
 * `height` and `draw(canvas)`.
 */
import { material, tint } from '../pixel-canvas.mjs'
import { EYES, GOLD, GRIP, HAIR, SKIN, TOP } from '../sprites/unique/parts/noelaniLook.mjs'

export const id = 'noelani'
export const width = 96
export const height = 128

/** A flat colour with no shading, for lines and small details. */
const flat = (color) => {
  return { base: color, light: color, shade: color, edge: color }
}

const SKIN_SHADE = flat(SKIN.shade)
const HAIR_DARK = flat(HAIR.shade)
const LINE = '#2a1f2e'
/** The pistols' barrels: darker than the battle sprite's, so they read as gun metal at this size. */
const GUNMETAL = material('#7c8497')

/** The whole portrait, back to front. */
export const draw = (canvas) => {
  drawBackHair(canvas)
  drawBody(canvas)
  drawCropTop(canvas)
  drawFace(canvas)
  drawFrontHair(canvas)
  drawFeatures(canvas)
  drawPistols(canvas)
  canvas.outline()
}

/** The long hair behind her: a big curtain from the crown down past the bottom of the picture, wider at the back. */
const drawBackHair = (canvas) => {
  canvas.polygon([[30, 10], [14, 30], [8, 70], [6, 128], [44, 128], [40, 80], [62, 70], [76, 60], [78, 30], [62, 8]], HAIR)
  // Strands down the back.
  for (const x of [14, 22, 30]) canvas.line([x + 4, 50], [x, 126], 1, HAIR_DARK, { edge: false })
}

/** Her neck, bare shoulders and arms, and the bare midriff under the top. */
const drawBody = (canvas) => {
  canvas.rect(46, 60, 58, 76, SKIN)
  // The shadow under her chin.
  canvas.polygon([[46, 62], [58, 66], [58, 70], [46, 68]], SKIN_SHADE, { edge: false })
  canvas.polygon([[18, 128], [22, 94], [30, 80], [46, 74], [60, 74], [76, 80], [84, 94], [86, 128]], SKIN)
  // The far arm's line down her side, and the near arm's.
  canvas.line([26, 88], [24, 128], 1, SKIN_SHADE, { edge: false })
  canvas.line([78, 90], [78, 128], 1, SKIN_SHADE, { edge: false })
}

/** The sleeveless red crop top: thin straps over the shoulders, then across the chest, ending above the navel. */
const drawCropTop = (canvas) => {
  canvas.line([40, 76], [37, 88], 3, TOP)
  canvas.line([64, 76], [67, 88], 3, TOP)
  canvas.polygon([[28, 90], [36, 86], [52, 88], [68, 86], [76, 90], [76, 114], [52, 116], [28, 114]], TOP)
  // A fold between the two sides, and the hem.
  canvas.line([52, 92], [52, 112], 1, flat(TOP.shade), { edge: false })
  canvas.line([29, 113], [75, 113], 1, flat(TOP.edge), { edge: false })
  // The navel, just under the hem.
  canvas.dots([[54, 122]], SKIN.shade)
}

/** Her face, turned three quarters to the right: a round skull, the jaw coming to a point at the chin on the right. */
const drawFace = (canvas) => {
  canvas.polygon([[34, 30], [38, 18], [52, 12], [68, 16], [76, 30], [76, 44], [72, 54], [62, 64], [56, 65], [44, 58], [36, 46]], SKIN)
}

/**
 * The hair in front of her face: heavy bangs with pointed ends across the forehead, a lock in front
 * of the far ear down past the jaw, and a long lock falling over the near shoulder to her chest.
 */
const drawFrontHair = (canvas) => {
  // The crown and bangs, cut into points above the eyes.
  canvas.polygon([[30, 34], [32, 16], [46, 6], [62, 6], [76, 16], [80, 30], [78, 38], [74, 30], [70, 36], [66, 27], [61, 35], [56, 26], [50, 34], [46, 25], [40, 36]], HAIR)
  // The lock at the side of the face nearest us, down past the jaw.
  canvas.polygon([[32, 30], [40, 34], [42, 52], [38, 70], [33, 74], [34, 56]], HAIR)
  // The long lock over the near shoulder and down her chest.
  canvas.polygon([[34, 60], [42, 66], [40, 90], [36, 104], [31, 108], [32, 88], [28, 70]], HAIR)
  // The far side lock, past the chin on the right.
  canvas.polygon([[74, 32], [80, 34], [80, 56], [76, 66], [74, 50]], HAIR)
  // Strands, and the anime shine: a band of light across the crown.
  for (const [from, to] of [[[44, 10], [42, 24]], [[56, 9], [56, 24]], [[68, 12], [70, 26]], [[36, 40], [37, 66]], [[35, 70], [34, 100]]]) {
    canvas.line(from, to, 1, HAIR_DARK, { edge: false })
  }
  canvas.dots([[40, 14], [41, 13], [42, 13], [43, 12], [48, 11], [49, 11], [50, 10], [51, 10], [60, 10], [61, 10], [62, 11], [66, 12]], tint(HAIR.base, 0.55))
}

/** Her eyes, brows, nose and mouth. The near eye (left) is wide; the far eye (right) narrower, turned away. */
const drawFeatures = (canvas) => {
  drawEye(canvas, 48, 41, 8)
  drawEye(canvas, 66, 41, 5)
  // Thin brows peeking under the bangs.
  canvas.dots([[45, 37], [46, 36], [47, 36], [48, 36], [49, 36]], HAIR.shade)
  canvas.dots([[65, 36], [66, 36], [67, 36], [68, 37]], HAIR.shade)
  // A small nose and a little smile.
  canvas.dots([[71, 49], [71, 50]], SKIN.shade)
  canvas.dots([[62, 56], [63, 57], [64, 57], [65, 56]], tint(SKIN.shade, -0.35))
  // A touch of blush under each eye.
  canvas.dots([[46, 52], [47, 52], [49, 52], [68, 52], [69, 52]], '#f0a7a0')
}

/**
 * One anime eye `w` pixels wide with its top-left corner at (x, y): a thick dark lash line along
 * the top, a tall amber iris (darker at the top), a dark pupil, and two white shines.
 */
const drawEye = (canvas, x, y, w) => {
  canvas.rect(x - 1, y, x + w, y + 1, flat(LINE), { edge: false })
  canvas.rect(x, y + 2, x + w - 1, y + 8, flat('#ffffff'), { edge: false })
  const iris = { x0: x + Math.floor(w / 4), x1: x + w - 1 }
  canvas.rect(iris.x0, y + 2, iris.x1, y + 8, flat(EYES), { edge: false })
  canvas.rect(iris.x0, y + 2, iris.x1, y + 3, flat(tint(EYES, -0.45)), { edge: false })
  canvas.rect(iris.x0 + 1, y + 4, iris.x1 - 1, y + 6, flat(tint(EYES, -0.6)), { edge: false })
  canvas.dots([[iris.x0, y + 4], [iris.x0 + 1, y + 4], [iris.x0, y + 5], [iris.x1, y + 7]], '#ffffff')
  canvas.rect(x, y + 9, x + w - 1, y + 9, flat(tint(SKIN.shade, -0.25)), { edge: false })
}

/**
 * Her twin pistols: the near one raised beside her face, barrel up, and the far one held low at her
 * side, pointing up and out. Each forearm comes up from the bottom of the picture to its hand.
 */
const drawPistols = (canvas) => {
  drawPistol(canvas, { base: [17, 104], barrel: [-0.42, -0.9], grip: [0.6, 0.8], length: 16, elbow: [27, 128], far: true })
  drawPistol(canvas, { base: [84, 54], barrel: [0, -1], grip: [0.55, 0.85], length: 20, elbow: [88, 128] })
}

/** A direction made one pixel long. */
const unit = ([x, y]) => {
  const length = Math.hypot(x, y) || 1
  return [x / length, y / length]
}

/**
 * One flintlock pistol, held in a hand. `base` is where the barrel meets the lock, `barrel` the way
 * the barrel points, `grip` the way the grip runs from the lock to the butt, `length` the barrel's.
 * Back to front: the forearm (from `elbow`), the grip with its gold butt cap, the barrel and its
 * muzzle ring, the lock with its gold plate and hammer, the trigger guard, then the hand round the grip.
 */
const drawPistol = (canvas, { base, barrel, grip, length, elbow, far = false }) => {
  const d = unit(barrel)
  const g = unit(grip)
  const at = (along, down) => [base[0] + d[0] * along + g[0] * down, base[1] + d[1] * along + g[1] * down]
  const skin = far ? { ...SKIN, base: SKIN.shade } : SKIN
  const hand = at(-1, 7)
  canvas.line(elbow, hand, 7, skin)
  canvas.line(at(0, 0), at(-2, 15), 5, GRIP)
  canvas.line(at(-2.5, 15), at(-1.5, 15), 6, GOLD)
  canvas.line(at(0, 0), at(length, 0), 4.5, GUNMETAL)
  canvas.line(at(length - 2, 0), at(length, 0), 5.5, material(tint(GUNMETAL.base, -0.35)))
  canvas.line(at(-2, 0), at(5, 0), 7, material(tint(GUNMETAL.base, -0.25)))
  canvas.dots([at(1, -1).map(Math.round), at(2, -1).map(Math.round), at(3, -1).map(Math.round)], GOLD.base)
  // The hammer: a little hook standing up at the back of the lock.
  canvas.line(at(-2, -3), at(-4, -6), 2.5, material(tint(GUNMETAL.base, -0.45)))
  // The trigger guard: a small loop in front of the grip.
  canvas.line(at(4, 3), at(2, 7), 1.5, GOLD, { edge: false })
  // The hand closed round the grip (over the forearm, drawn first), the butt showing below it.
  canvas.ellipse(hand[0], hand[1], 4.5, 4.5, skin)
  for (const step of [-2, 0, 2]) canvas.line(at(-4, 7 + step), at(2, 7 + step), 1, SKIN_SHADE, { edge: false })
}
