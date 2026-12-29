/**
 * Undead knights and riders: the knight in full plate over its bones, and the
 * mounted ones, drawn small enough that rider and mount fit one tile (a
 * skeletal horse, or for the troll an elephant-like beast).
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'
import { BONE, GOLD, WOOD, DARK, SHINE, glowingEyes } from './shared.mjs'

const PLATE = material('#5c6273')
const DARK_PLATE = material('#3e4250')
const CAPE = material('#7f1d1d')
const SLIT = material('#15121e')
const KNIGHT_GLOW = '#f87171'

/**
 * A flat-topped bucket helm facing left: a glowing eye slit across it, a dark
 * bar down the face (the T), a gold rim and a red crest. `half` and `tall`
 * are how far it reaches from its middle, across and up/down.
 */
const bucketHelm = (canvas, x, y, half, tall) => {
  canvas.polygon([[x - half, y - tall + 2], [x - half + 2, y - tall], [x + half - 2, y - tall], [x + half, y - tall + 2], [x + half, y + tall], [x - half, y + tall]], PLATE)
  canvas.rect(x - half, y - 1, x + 1, y, SLIT, { edge: false })
  canvas.rect(x - 3, y - 1, x - 2, y + tall - 2, SLIT, { edge: false })
  canvas.dots([[x - half + 1, y - 1], [x - 1, y - 1]], KNIGHT_GLOW)
  canvas.dots([[x - half + 1, y], [x - 1, y]], '#fecaca')
  canvas.rect(x - half, y + tall, x + half, y + tall, GOLD, { edge: false })
  canvas.rect(x - 1, y - tall - 2, x + 1, y - tall - 1, CAPE, { edge: false })
  canvas.dots([[x + half - 2, y - tall + 2]], SHINE)
}

/** A torn cape hanging behind, from the shoulders down to a ragged hem at `hemY`, flaring out to the right. */
const tornCape = (canvas, x0, x1, top, hemY, flare) => {
  const hem = []
  for (let i = 0; i <= 6; i++) hem.push([x1 + flare - (i * (x1 - x0 + flare + 2)) / 6, hemY - (i % 2 === 0 ? 0 : 3)])
  canvas.polygon([[x0, top], [x1, top], ...hem], CAPE)
}

/** A kite shield, point down, with a gold rim and a pale skull on its dark face. */
const kiteShield = (canvas, x, y, w, h) => {
  canvas.polygon([[x - w, y - h], [x + w, y - h], [x + w, y + h * 0.2], [x, y + h], [x - w, y + h * 0.2]], GOLD)
  canvas.polygon([[x - w + 1, y - h + 1], [x + w - 1, y - h + 1], [x + w - 1, y + h * 0.2], [x, y + h - 1.5], [x - w + 1, y + h * 0.2]], material('#2f3340'), { edge: false })
  canvas.ellipse(x, y - 2, 2, 1.8, BONE, { edge: false })
  canvas.dots([[x - 1, y - 2], [x + 1, y - 2]], SHADOW)
}

/**
 * The undead knight: a big skeleton in blackened full plate. Bare bones show
 * at the neck, waist, thighs and forearms. A torn red cape hangs behind and a
 * kite shield is held up in front.
 */
const undeadKnight = (canvas) => {
  tornCape(canvas, 11, 25, 13, 35, 6)
  for (const [hip, knee, foot] of [[[15, 25], [14, 29], [12, 33]], [[21, 25], [22, 29], [23, 33]]]) {
    canvas.line(hip, knee, 2, BONE)
    canvas.line(knee, foot, 4, PLATE)
    canvas.ellipse(knee[0], knee[1], 2, 1.6, PLATE)
    canvas.rect(foot[0] - 3, 33, foot[0] + 2, 35, DARK_PLATE)
  }
  canvas.rect(17, 22, 18, 26, BONE)
  canvas.ellipse(17.5, 25.5, 4.5, 1.6, BONE)
  for (const x of [10, 21]) canvas.rect(x, 25, x + 4, 27, DARK_PLATE)
  for (const x of [8, 28]) canvas.line([x, 16], [x + (x < 18 ? -2 : 2), 24], 2, BONE)
  canvas.polygon([[10, 13], [26, 13], [25, 22], [11, 22]], PLATE)
  canvas.rect(10, 13, 25, 13, GOLD, { edge: false })
  canvas.rect(17, 14, 18, 21, DARK_PLATE, { edge: false })
  canvas.dots([[23, 15]], SHINE)
  for (const x of [9, 27]) {
    canvas.ellipse(x, 14, 4, 3, DARK_PLATE)
    canvas.rect(x - 3, 16, x + 3, 16, GOLD, { edge: false })
  }
  canvas.rect(17, 11, 19, 12, BONE)
  bucketHelm(canvas, 18, 6, 6, 5)
  kiteShield(canvas, 6, 22, 4.5, 7)
}

/**
 * A skeletal horse side on, facing left, filling the picture's width: a long
 * skull with a red-glowing eye, a neck with a ghostly grey mane, ribs under the
 * spine, four bony legs with dark hooves and a wispy tail. `barding` adds a
 * ragged cloth over its body and an iron plate down its face.
 */
const skeletalHorse = (canvas, barding) => {
  const hip = [28, 20]
  const withers = [14, 19]
  const poll = [9, 9]
  const wisp = material('#6b7280')
  const farBone = material('#b8b09a')
  for (const [from, to] of [[hip, [31, 35]], [[withers[0] + 1, 22], [17, 35]]]) canvas.line(from, to, 2, farBone, { edge: false })
  canvas.line(hip, [34, 27], 2, wisp, { edge: false })
  canvas.line(hip, withers, 2.5, material(tint(BONE.base, -0.2)), { edge: false })
  for (let i = 0; i < 4; i++) canvas.line([16 + i * 3, 20], [16 + i * 3, 26 - Math.abs(i - 1.5)], 1.5, BONE, { edge: false })
  canvas.ellipse(hip[0], hip[1] + 1, 3, 2.5, BONE)
  if (barding) {
    canvas.polygon([[31, 18], [12, 17], [12, 28], [15, 27], [18, 29], [21, 27], [24, 29], [27, 27], [30, 29]], barding)
    canvas.rect(12, 17, 31, 17, GOLD, { edge: false })
  }
  canvas.line([hip[0] - 1, 22], [hip[0] - 3, 28], 2.5, BONE, { edge: false })
  canvas.line([hip[0] - 3, 28], [27, 35], 2, BONE, { edge: false })
  canvas.line([withers[0], 22], [13, 35], 2, BONE, { edge: false })
  for (const x of [12, 16, 26, 30]) canvas.rect(x, 34, x + 2, 35, material('#4a4440'))
  canvas.line(withers, poll, 3, material(tint(BONE.base, -0.2)), { edge: false })
  for (let i = 0; i < 3; i++) canvas.line([withers[0] - 1 - i * 2, withers[1] - 3 - i * 3], [withers[0] + 3 - i * 2, withers[1] - 2 - i * 3], 1.4, wisp, { edge: false })
  canvas.polygon([[poll[0] + 2, poll[1] - 1], [poll[0] - 2, poll[1] - 3], [poll[0] - 8, poll[1] + 5], [poll[0] - 8, poll[1] + 8], [poll[0] - 5, poll[1] + 8], [poll[0], poll[1] + 4]], BONE)
  canvas.ellipse(poll[0] - 0.5, poll[1], 3, 2.5, BONE)
  canvas.polygon([[poll[0], poll[1] - 2], [poll[0] + 1, poll[1] - 6], [poll[0] + 2, poll[1] - 1]], BONE)
  if (barding) canvas.polygon([[poll[0] - 1, poll[1] - 3], [poll[0] - 4, poll[1] - 3], [poll[0] - 8, poll[1] + 4], [poll[0] - 6, poll[1] + 6]], DARK_PLATE)
  canvas.rect(poll[0] - 2, poll[1] - 1, poll[0] - 1, poll[1], DARK, { edge: false })
  canvas.dots([[poll[0] - 2, poll[1] - 1]], '#f87171')
  canvas.dots([[poll[0] - 6, poll[1] + 8], [poll[0] - 4, poll[1] + 8]], '#f4f1e6')
}

/** The undead knight on its barded warhorse: a plated leg down the horse's side, the breastplate, a shoulder plate, the helm and its torn cape. */
const mountedUndeadKnight = (canvas) => {
  tornCape(canvas, 19, 25, 9, 21, 5)
  skeletalHorse(canvas, CAPE)
  canvas.line([21, 19], [17, 22], 3, PLATE)
  canvas.line([17, 22], [18, 27], 2.5, DARK_PLATE)
  canvas.rect(15, 26, 19, 27, DARK_PLATE)
  canvas.polygon([[18, 9], [26, 9], [25, 19], [19, 19]], PLATE)
  canvas.rect(18, 9, 25, 9, GOLD, { edge: false })
  canvas.line([19, 11], [15, 16], 2, BONE)
  canvas.ellipse(19, 10, 3, 2.2, DARK_PLATE)
  bucketHelm(canvas, 22, 5, 4, 4)
}

/** A plain skeleton on a bare skeletal horse: a small skull, ribs on the saddle, a bony leg and arm. */
const mountedSkeleton = (canvas) => {
  skeletalHorse(canvas, null)
  canvas.line([23, 8], [26, 15], 1.6, material('#b8b09a'), { edge: false })
  canvas.rect(21, 8, 22, 19, material(tint(BONE.base, -0.2)), { edge: false })
  for (const y of [10, 12.5, 15]) canvas.line([18.5, y], [25.5, y], 1.4, BONE, { edge: false })
  canvas.ellipse(21.5, 18.5, 3.5, 1.5, BONE)
  canvas.line([20, 19], [16, 22], 2, BONE)
  canvas.line([16, 22], [17, 27], 1.8, BONE)
  canvas.line([19, 10], [15, 16], 1.8, BONE)
  canvas.ellipse(21, 4, 4, 3.8, BONE)
  canvas.rect(19, 7, 23, 7, BONE.edge, { edge: false })
  glowingEyes(canvas, 20.5, 3, 1.5, '#f87171')
}

/**
 * A troll riding a big grey elephant-like beast, facing left: the beast's
 * pillar legs, round body, big head with a floppy ear, tusks and a long
 * curling trunk; a red blanket and a wooden howdah on its back; and the green
 * troll (club troll colours) sitting in the howdah.
 */
const mountedTroll = (canvas) => {
  const hide = material('#8a7f78')
  const farHide = material(tint('#8a7f78', -0.2))
  const trollSkin = material('#6b8f4e')
  for (const x of [11, 29]) canvas.rect(x - 2, 24, x + 2, 35, farHide)
  canvas.ellipse(19, 22, 13, 7.5, hide)
  for (const x of [8, 25]) canvas.rect(x - 2, 25, x + 2, 35, hide)
  for (const x of [6, 8, 10, 23, 25, 27]) canvas.dots([[x, 35]], '#d6cfc4')
  canvas.line([3, 21], [2, 27], 3, hide, { edge: false })
  canvas.line([2, 27], [3, 31], 2.2, hide, { edge: false })
  canvas.line([3, 31], [5, 32], 1.8, hide, { edge: false })
  canvas.ellipse(6, 18, 5.5, 5.5, hide)
  canvas.line([5, 22], [2, 25], 1.8, BONE)
  canvas.line([2, 25], [1, 22], 1.4, BONE)
  canvas.ellipse(10, 19, 3, 4.5, material(tint('#8a7f78', -0.12)))
  canvas.rect(4, 16, 5, 16, SHADOW, { edge: false })
  canvas.polygon([[7, 14], [30, 14], [30, 21], [26, 19], [22, 21], [18, 19], [14, 21], [10, 19], [8, 21]], material('#9f1239'))
  canvas.rect(7, 14, 30, 14, GOLD, { edge: false })
  canvas.ellipse(19, 9, 5.5, 4, trollSkin)
  canvas.line([23, 8], [25, 12], 3, material(tint('#6b8f4e', -0.18)))
  canvas.rect(9, 10, 28, 13, WOOD)
  canvas.rect(9, 10, 28, 10, material('#4d301a'), { edge: false })
  for (const x of [9, 28]) canvas.rect(x, 5, x, 9, material('#4d301a'), { edge: false })
  canvas.line([14, 8], [11, 10], 3, trollSkin)
  canvas.ellipse(16, 4, 4, 3.5, trollSkin)
  canvas.rect(13, 3, 18, 3, material(tint('#6b8f4e', -0.4)), { edge: false })
  canvas.dots([[14, 4], [17, 4]], '#facc15')
  canvas.dots([[14, 6], [17, 6]], BONE.base)
}

/** Every knight's and rider's picture, by enemy kind. */
export const KNIGHT_PICTURES = {
  undead_knight: undeadKnight,
  mounted_undead_knight: mountedUndeadKnight,
  mounted_skeleton: mountedSkeleton,
  mounted_troll: mountedTroll,
}
