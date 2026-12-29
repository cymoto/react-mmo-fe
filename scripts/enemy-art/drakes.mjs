/** Drakes: small winged fire, ice and poison drakes in flight. */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'

/**
 * A small winged drake in flight, facing left: a long neck and horned head,
 * a body with a paler belly, two bat-like wings spread up behind it (the far
 * one a shade darker), short legs tucked under and a barbed tail. Each kind
 * adds its own element around its jaws: embers, frost or dripping venom.
 */
const drake = (colors, element) => {
  return (canvas) => {
    // Back to front: each part is drawn over the ones before it.
    drawDrakeBack(canvas, colors)
    drawDrakeBody(canvas, colors)
    drawDrakeNearWing(canvas, colors)
    drawDrakeHead(canvas, colors)
    element(canvas)
  }
}

/** The far wing, peeking out above and behind the near one, and the tail curling down and back to a barb. */
const drawDrakeBack = (canvas, colors) => {
  const scales = material(colors.scales)
  canvas.polygon([[20, 15], [25, 1], [28, 6], [34, 6], [31, 12], [33, 15], [28, 17]], material(tint(colors.wing, -0.3)))
  canvas.line([26, 23], [31, 27], 2.5, scales)
  canvas.line([31, 27], [34, 31], 1.6, scales)
  canvas.polygon([[33, 30], [35, 34], [31, 33]], material(colors.horn))
}

/** The body with its pale belly, and short legs tucked under, with little claws. */
const drawDrakeBody = (canvas, colors) => {
  const scales = material(colors.scales)
  canvas.ellipse(20, 22, 8, 5, scales)
  canvas.ellipse(18, 24.5, 5.5, 2.2, material(colors.belly), { edge: false })
  for (const [x0, x1] of [[15, 13], [23, 23]]) {
    canvas.line([x0, 26], [x1, 30], 2, scales)
    canvas.dots([[x1 - 1, 31], [x1 + 1, 31]], colors.horn)
  }
}

/** The near wing: a skin stretched between three bony fingers, spread up from the shoulder. */
const drawDrakeNearWing = (canvas, colors) => {
  const shoulder = [19, 17]
  // The skin's edge dips in between the fingers (a bat's scalloped wing).
  canvas.polygon([shoulder, [11, 2], [16, 6], [21, 1], [23, 8], [30, 9], [25, 13], [24, 17]], material(colors.wing))
  const bone = material(tint(colors.wing, -0.4))
  for (const tip of [[11, 2], [21, 1], [30, 9]]) canvas.line(shoulder, tip, 1.2, bone, { edge: false })
  canvas.dots([[11, 2], [21, 1], [30, 9]], colors.horn)
}

/** The neck reaching forward and up, and the head: a wedge of a snout pointing left, two swept-back horns, a glowing eye. */
const drawDrakeHead = (canvas, colors) => {
  const scales = material(colors.scales)
  const horn = material(colors.horn)
  canvas.line([14, 20], [9, 14], 3.5, scales)
  canvas.dots([[12, 19], [10, 17]], colors.belly)
  canvas.ellipse(8, 11, 4, 3, scales)
  canvas.polygon([[5, 9], [1, 11], [1, 13], [6, 14]], scales)
  canvas.line([10, 9], [14, 5], 1.4, horn)
  canvas.line([8, 8], [11, 4], 1.2, horn)
  canvas.dots([[7, 10]], colors.eye)
  canvas.dots([[2, 11]], SHADOW)
}

/** Embers puffing out of a fire drake's jaws. */
const drakeEmbers = (canvas) => {
  canvas.dots([[0, 15], [2, 16], [1, 18]], '#fb923c')
  canvas.dots([[0, 17], [3, 18]], '#fde047')
  canvas.dots([[19, 21], [22, 22]], '#fdba74')
}

/** Frost crystals on an ice drake's wings and a cold mist off its jaws. */
const drakeFrost = (canvas) => {
  canvas.dots([[0, 15], [2, 16], [1, 17]], '#e0f2fe')
  for (const [x, y] of [[15, 7], [23, 6], [26, 11]]) canvas.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#ffffff')
}

/** Green venom dripping from a poison drake's jaws. */
const drakeVenom = (canvas) => {
  canvas.dots([[2, 15], [2, 16], [4, 15], [4, 17], [4, 18]], '#a3e635')
  canvas.dots([[2, 18], [4, 20]], '#d9f99d')
  canvas.dots([[18, 21], [21, 23]], '#365314')
}

/** Every drake's picture, by enemy kind. */
export const DRAKE_PICTURES = {
  fire_drake: drake({ scales: '#b91c1c', wing: '#ea580c', belly: '#f59e0b', horn: '#fcd34d', eye: '#fde047' }, drakeEmbers),
  ice_drake: drake({ scales: '#7fb3e0', wing: '#bfdbfe', belly: '#e0f2fe', horn: '#f8fafc', eye: '#22d3ee' }, drakeFrost),
  poison_drake: drake({ scales: '#4d7c0f', wing: '#65a30d', belly: '#bef264', horn: '#d9f99d', eye: '#facc15' }, drakeVenom),
}
