/**
 * The pirate mercenary's garb, drawn over the body in every hero pose
 * (n: "a buff shirtless guy who uses big hammer"):
 * - a bare, tanned, muscular chest and arms (broad shoulders, pecs and abs,
 *   thick arms with a bulging bicep, leather wraps at the wrists),
 * - a red bandana with white dots, knotted at the back with two tails flying,
 * - a black eyepatch on a strap, one fierce eye, a dark beard and a gold earring,
 * - a crimson sash tied round the waist with its end hanging down,
 * - baggy cream trousers with navy stripes, and tall black boots with folded cuffs.
 * Troops only (src/config/troopOutfits.ts): never sold, so no player looks like this.
 *
 * Unlike armor, this layer paints skin: it covers the body's grey undershirt
 * and pale face with tanned skin, so the troop shows bare-chested.
 *
 * Each armor file exports `id` (the armor's id: a gear id, a bandit armor id or a troop outfit id) and `draw(canvas, pose, row)`.
 */
import { bend, joints, material, tint, tintMat } from '../frame.mjs'
import { drawInBodyOrder } from './parts/layers.mjs'

export const id = 'pirate-garb'

// The same colours as its still picture (scripts/draw-armor-art.mjs).
const SKIN = material('#c8875a')
const BANDANA = material('#d0342c')
const SASH = material('#8e1f33')
const TROUSERS = material('#e4d8bc')
const STRIPE = material('#34467a')
const BOOTS = material('#2b2320')
const WRAPS = material('#7a5636')
const BEARD = '#2a1c14'
const GOLD = '#f2c94c'

export const draw = (canvas, pose) => {
  const j = joints(pose)
  drawInBodyOrder(pose, {
    backLeg: () => baggyLeg(canvas, j.backHip, pose.feet[1], -0.2),
    backArm: () => bareArm(canvas, j.backShoulder, pose.back, -0.15),
    chest: () => {
      bareChest(canvas, pose.bob)
      sash(canvas, pose.bob)
    },
    frontLeg: () => baggyLeg(canvas, j.frontHip, pose.feet[0], 0),
    // The near arm a touch lighter than the chest, so it shows up when it hangs in front of it.
    frontArm: () => bareArm(canvas, j.frontShoulder, pose.front, 0.1, { bicep: true }),
    head: () => pirateHead(canvas, j.head),
  })
  // Last, paint navy stripes down every trouser-coloured pixel (the legs are shaded, so all their shades count).
  stripePattern(canvas)
}

// ---------------------------------------------------------------------------
// The body: bare chest and arms, sash, trousers and boots
// ---------------------------------------------------------------------------

/** The bare torso: wider than the body's shirt at the shoulders (buff), narrowing to the waist, with pecs and abs. */
const bareChest = (canvas, b) => {
  canvas.polygon([[16, 22 + b], [31, 22 + b], [30, 28 + b], [28.5, 35 + b], [19, 35 + b], [17.5, 28 + b]], SKIN)
  // The line under the pecs, and a split down the middle.
  canvas.line([19, 28 + b], [23, 29 + b], 1, flat(SKIN.shade), { edge: false })
  canvas.line([24, 29 + b], [29, 28 + b], 1, flat(SKIN.shade), { edge: false })
  canvas.dots([[23, 25 + b], [23, 26 + b], [23, 27 + b]], SKIN.shade)
  // Two rows of abs, and a shine on the near pec.
  canvas.dots([[22, 31 + b], [25, 31 + b], [22, 33 + b], [25, 33 + b]], SKIN.shade)
  canvas.dots([[26, 25 + b], [27, 25 + b], [26, 26 + b]], SKIN.light)
}

/** The crimson sash round the waist, knotted at the front with its end hanging down the hip. */
const sash = (canvas, b) => {
  canvas.rect(17, 33 + b, 29, 35 + b, SASH)
  canvas.ellipse(27.5, 34 + b, 1.8, 1.8, tintMat(SASH, 0.15))
  canvas.polygon([[26, 35 + b], [29, 35 + b], [30, 40 + b], [27, 41 + b]], tintMat(SASH, -0.1))
}

/**
 * A thick bare arm from the shoulder to the hand: a round deltoid, a big upper arm and
 * forearm, a leather wrap at the wrist and a fist. `shade` darkens the arm further back;
 * `bicep` adds a bulge and a shine to the near arm.
 */
const bareArm = (canvas, shoulder, hand, shade, { bicep = false } = {}) => {
  const skin = tintMat(SKIN, shade)
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.ellipse(shoulder[0], shoulder[1] + 0.5, 3.5, 3, skin)
  canvas.line(shoulder, elbow, 6, skin)
  if (bicep) canvas.ellipse((shoulder[0] + elbow[0]) / 2, (shoulder[1] + elbow[1]) / 2 + 0.5, 2.5, 2, skin, { edge: false })
  canvas.line(elbow, hand, 5, skin)
  canvas.line(between(elbow, hand, 0.65), between(elbow, hand, 0.85), 5.5, tintMat(WRAPS, shade))
  canvas.ellipse(hand[0], hand[1], 2.5, 2.5, skin)
  if (bicep) canvas.dots([[Math.round(shoulder[0]) - 1, Math.round(shoulder[1]) - 1]], skin.light)
}

/** A baggy trouser leg from the hip to the foot (wider than the body's leg), into a tall boot with a folded cuff. */
const baggyLeg = (canvas, hip, foot, shade) => {
  const cloth = tintMat(TROUSERS, shade)
  const knee = bend(hip, foot, [1, 0])
  canvas.line(hip, knee, 7, cloth)
  canvas.line(knee, [foot[0], foot[1] - 3], 6.5, cloth)
  canvas.rect(foot[0] - 3, foot[1] - 5, foot[0] + 3, foot[1] - 1, tintMat(BOOTS, shade))
  canvas.rect(foot[0] - 3, foot[1] - 5, foot[0] + 3, foot[1] - 5, tintMat(BOOTS, shade + 0.25), { edge: false })
  canvas.rect(foot[0] - 3, foot[1] - 2, foot[0] + 5, foot[1], tintMat(BOOTS, shade))
}

/** Every third column of trouser-coloured pixels turned navy, light for light and shade for shade, so the stripes keep the shading. */
const stripePattern = (canvas) => {
  const swaps = new Map()
  for (const amount of [0, -0.2]) {
    const cloth = tintMat(TROUSERS, amount)
    const stripe = tintMat(STRIPE, amount)
    for (const part of ['light', 'base', 'shade']) swaps.set(cloth[part], stripe[part])
  }
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const swap = swaps.get(canvas.pixels[y][x])
      if (swap && x % 3 === 0) canvas.set(x, y, swap)
    }
  }
}

// ---------------------------------------------------------------------------
// The head: tanned face, bandana, eyepatch, eye, beard, earring
// ---------------------------------------------------------------------------

/** The pirate's head, drawn a little bigger than the body's so its pale face and hair never peek out. */
const pirateHead = (canvas, [hx, hy]) => {
  canvas.ellipse(hx, hy, 9.5, 9, SKIN)
  beard(canvas, hx, hy)
  bandana(canvas, hx, hy)
  eyepatch(canvas, hx, hy)
  // One fierce eye under a heavy brow, and a gold hoop in the ear.
  canvas.dots([[hx + 6, hy + 1], [hx + 6, hy + 2]], '#1b1f2a')
  canvas.dots([[hx + 5, hy - 1], [hx + 6, hy - 1], [hx + 7, hy - 1]], BEARD)
  canvas.dots([[hx - 3, hy + 4], [hx - 4, hy + 5], [hx - 3, hy + 6]], GOLD)
}

/** A short dark beard along the jaw and chin. */
const beard = (canvas, hx, hy) => {
  canvas.polygon([[hx - 1, hy + 4], [hx + 3, hy + 5], [hx + 9.5, hy + 3], [hx + 8, hy + 8], [hx + 3, hy + 10], [hx - 2, hy + 8]], flat(BEARD), { edge: false })
  // The mouth: a tanned gap in the beard.
  canvas.dots([[hx + 6, hy + 5], [hx + 7, hy + 5]], SKIN.shade)
}

/** The red bandana over the top of the head, knotted at the back with two tails flying out, with white dots. */
const bandana = (canvas, hx, hy) => {
  canvas.line([hx - 8, hy - 3], [hx - 14, hy - 6], 2.5, BANDANA)
  canvas.line([hx - 8, hy - 1], [hx - 13, hy + 3], 2, BANDANA)
  canvas.polygon([[hx - 10, hy - 1], [hx - 8, hy - 7], [hx - 2, hy - 10], [hx + 4, hy - 10], [hx + 9, hy - 6], [hx + 10.5, hy - 2], [hx - 10, hy - 1]], BANDANA)
  canvas.ellipse(hx - 9, hy - 2, 2, 2, tintMat(BANDANA, -0.1))
  canvas.dots([[hx - 4, hy - 7], [hx + 1, hy - 8], [hx + 6, hy - 6], [hx - 1, hy - 4], [hx + 4, hy - 3]], tint(BANDANA.base, 0.7))
}

/** A black eyepatch over the far eye, on a strap running up under the bandana. */
const eyepatch = (canvas, hx, hy) => {
  canvas.line([hx + 2, hy + 1], [hx - 5, hy - 2], 1, flat('#1b1f2a'), { edge: false })
  canvas.ellipse(hx + 2, hy + 1.5, 2, 2, flat('#15121e'), { edge: false })
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** A flat "material" of one colour (no light side, shade or edge), for lines and small marks. */
const flat = (color) => {
  return { base: color, light: color, shade: color, edge: color }
}

/** The point a share `t` of the way from a to b (0 = at a, 1 = at b). */
const between = (a, b, t) => {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}
