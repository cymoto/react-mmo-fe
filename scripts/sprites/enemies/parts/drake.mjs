/**
 * The winged body every drake in this folder shares (fire, ice and poison):
 * a long neck and horned head, a body with a pale belly, two bat-like wings
 * (the far one a shade darker), short legs tucked under and a barbed tail,
 * like the still pictures (public/art/enemies/*_drake.svg).
 *
 * This file sits in a sub-folder on purpose: scripts/draw-sprite-sheets.mjs
 * only loads the .mjs files directly inside enemies/, so a helper here isn't
 * mistaken for an enemy.
 *
 * Drawn facing right; the sheet is mirrored so it faces left.
 * A drake hovers, so it never touches the ground: in idle its wings flap
 * (up, level, down, level) and its body bobs with each beat. Its attack:
 * it rears back with its wings high, then lunges forward with its jaws wide
 * and a burst of its element (fire, frost or venom), then settles back.
 */
import { material, tint } from '../../frame.mjs'

/**
 * A drake pose:
 * - x, bob: how far the whole drake is moved forward and down,
 * - wing: 0 with the wings straight up, 1 with them swept down,
 * - neck: how far the head is pulled back (rearing) or pushed forward (biting), in pixels,
 * - jaw: 0 for a shut mouth up to 1 for wide open,
 * - burst: true on the frame its element bursts out of its jaws.
 */
export const drakePose = ({ x = 0, bob = 0, wing = 0.5, neck = 0, jaw = 0, burst = false }) => {
  return { x, bob, wing, neck, jaw, burst }
}

/** Idle: one wing beat, the body rising as the wings come down. */
export const DRAKE_IDLE = [
  drakePose({ wing: 0, bob: 1 }),
  drakePose({ wing: 0.5, bob: 0 }),
  drakePose({ wing: 1, bob: -1 }),
  drakePose({ wing: 0.5, bob: 0 }),
]

/** Attack: rear back, wings high and jaws opening; lunge and bite with a burst; settle. */
export const DRAKE_ATTACK = [
  drakePose({ x: -1, bob: -1, wing: 0, neck: -3, jaw: 0.4 }),
  drakePose({ x: -2, bob: -2, wing: 0, neck: -4, jaw: 1 }),
  drakePose({ x: 1, bob: 1, wing: 1, neck: 3, jaw: 1, burst: true }),
  drakePose({ x: 1, bob: 0, wing: 0.5, neck: 0, jaw: 0.2 }),
]

/** The three wing finger tips with the wings up, level and swept down (front finger first). */
const WING_UP = [[34, 2], [25, 1], [15, 5]]
const WING_LEVEL = [[42, 12], [33, 7], [18, 9]]
const WING_DOWN = [[38, 34], [30, 37], [19, 34]]
/**
 * The whole drake is drawn this many pixels left of the points below, so its
 * jaws stay inside the frame with room in front for its bite's burst.
 */
const SHIFT_LEFT = 9
/** Where the wing joins the body. */
const SHOULDER = [25, 23]

/**
 * Makes a drake's draw function from its colours and its element:
 * - colors: { scales, wing, belly, horn, eye } as hex colours,
 * - element: { aura(canvas, at, pose), burst(canvas, mouth) }: the little extra it shows
 *   all the time (embers, frost, a drip) and the burst out of its jaws when it bites.
 */
export const drakeDrawer = (colors, element) => {
  const scales = material(colors.scales)
  const wing = material(colors.wing)
  const farWing = material(tint(colors.wing, -0.3))
  const wingBone = material(tint(colors.wing, -0.45))
  const belly = material(colors.belly)
  const horn = material(colors.horn)

  return (canvas, pose) => {
    const at = ([px, py]) => [px + pose.x - SHIFT_LEFT, py + pose.bob]
    const tips = wingTips(pose.wing)
    // Back to front: the far wing, the tail, the body and legs, the near wing, the neck and head.
    drawWing(canvas, at, tips.map(([tx, ty]) => [tx - 4, ty - 2]), [SHOULDER[0] - 3, SHOULDER[1] - 1], farWing, null)
    tail(canvas, at, scales, horn)
    canvas.ellipse(...at([24, 29]), 10, 6, scales)
    canvas.ellipse(...at([26, 32]), 7, 2.5, belly, { edge: false })
    for (const [x0, x1] of [[20, 18], [29, 30]]) {
      canvas.line(at([x0, 33]), at([x1, 39]), 2.2, scales)
      canvas.dots([at([x1 - 1, 40]), at([x1 + 1, 40])], colors.horn)
    }
    drawWing(canvas, at, tips, SHOULDER, wing, wingBone, colors.horn)
    const head = at([39 + pose.neck, 15 + Math.round(pose.neck / 3)])
    // The snout's tip, where embers, frost or venom come out.
    canvas.line(at([31, 26]), head, 4.5, scales)
    canvas.dots([at([33, 25]), at([35, 21])], colors.belly)
    drawHead(canvas, head, pose.jaw, scales, horn, colors.eye)
    const mouth = [head[0] + 8, head[1] + 2]
    element.aura(canvas, at, pose, mouth)
    if (pose.burst) element.burst(canvas, mouth)
  }
}

/** The finger tips for a wing position from 0 (up) to 1 (down), going through level halfway. */
const wingTips = (wing) => {
  const [from, to, t] = wing <= 0.5 ? [WING_UP, WING_LEVEL, wing * 2] : [WING_LEVEL, WING_DOWN, (wing - 0.5) * 2]
  return from.map(([fx, fy], i) => [Math.round(fx + (to[i][0] - fx) * t), Math.round(fy + (to[i][1] - fy) * t)])
}

/** One wing: skin stretched from the shoulder over three bony fingers, its edge dipping in between them. */
const drawWing = (canvas, at, tips, shoulder, skin, bone, tipColor) => {
  const dip = (a, b) => [Math.round((a[0] + b[0]) / 2 + (shoulder[0] - (a[0] + b[0]) / 2) * 0.3), Math.round((a[1] + b[1]) / 2 + (shoulder[1] - (a[1] + b[1]) / 2) * 0.3)]
  const back = [shoulder[0] - 6, shoulder[1] + 2]
  const outline = [shoulder, tips[0], dip(tips[0], tips[1]), tips[1], dip(tips[1], tips[2]), tips[2], back]
  canvas.polygon(outline.map(at), skin)
  if (!bone) return
  for (const tip of tips) canvas.line(at(shoulder), at(tip), 1.2, bone, { edge: false })
  canvas.dots(tips.map(at), tipColor)
}

/** The tail: thick at the body, thinning as it curls down and back to an arrow-shaped barb. */
const tail = (canvas, at, scales, horn) => {
  canvas.line(at([16, 31]), at([14, 36]), 3, scales)
  canvas.line(at([14, 36]), at([13, 41]), 1.8, scales)
  canvas.polygon([at([11, 40]), at([15, 40]), at([13, 45])], horn)
}

/** The head: a snout pointing right, a lower jaw that drops open, two swept-back horns and a glowing eye. */
const drawHead = (canvas, [x, y], jaw, scales, horn, eye) => {
  const drop = Math.round(jaw * 4)
  // The lower jaw first, so the upper snout sits over its back end.
  canvas.polygon([[x - 1, y + 2], [x + 7, y + 2 + drop], [x + 6, y + 4 + drop], [x, y + 4]], scales)
  canvas.ellipse(x, y, 5, 3.5, scales)
  canvas.polygon([[x + 2, y - 2], [x + 8, y], [x + 8, y + 2], [x + 2, y + 2]], scales)
  if (jaw > 0.3) canvas.dots([[x + 5, y + 3], [x + 6, y + 3 + Math.floor(drop / 2)]], '#7f1d1d')
  canvas.line([x - 2, y - 2], [x - 7, y - 7], 1.6, horn)
  canvas.line([x, y - 3], [x - 4, y - 8], 1.3, horn)
  canvas.dots([[x + 1, y - 1], [x + 2, y - 1]], eye)
  canvas.dots([[x + 7, y]], tint(scales.base, -0.5))
}
