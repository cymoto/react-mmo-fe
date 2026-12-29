/**
 * A great hammer: a huge two-handed war hammer, bigger than the great axe. A
 * long dark haft with a leather grip, and a massive square steel head across
 * its top with a flat striking face at each end and a gold band round the
 * middle. Walking about it's carried low in the front hand, head down, the way
 * the pose aims, as if it's too heavy to lift. Colours match its still
 * picture, public/art/gear/great-hammer.svg.
 *
 * It doesn't chop like the other swing weapons: its swing row is its own
 * smash, in four beats (see SMASH_HOLDS):
 *   1. wound up: the hammer hauled back over the shoulder, its head hanging
 *      behind the hero's back,
 *   2. the top: raised high above and behind the head (the fight card holds
 *      this frame for a long beat, see src/config/hammerSmash.ts),
 *   3. the smash: whipping forward and down, with a swoosh behind the head,
 *   4. the impact: the head slammed down on the ground in front, dust kicked up.
 * The hero's body uses the same swing poses as every weapon; the fight card
 * leans the whole hero back during the windup and lunges them in for the smash.
 *
 * Tiers: the two striking faces (the head's edges) take the tier's colour, and
 * on gem tiers a small gem is set into the steel either side of the gold band.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row, options)`,
 * where `options.tier` is the gear tier to draw (see scripts/sprites/tierParts.mjs).
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { FRAME, joints, material, POSES, unit } from '../frame.mjs'
import { edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'great-hammer'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

const WOOD = material('#6a4024')
const LEATHER = material('#7a4a2c')
const STEEL = material('#c4cad8')
const GOLD = material('#e2b848')
const SHINE = '#ffffff'
/** The swoosh's arcs round the front shoulder: how far out each one is, and its colour (the outer one fainter). */
const SWOOSH_ARCS = [
  [17, '#dfe6f2'],
  [19, '#8fa0b8'],
]
/** The dust and chips kicked up where it lands. */
const DUST = '#c8b48a'
const DUST_DARK = '#8a7454'

/** How far past the front hand the middle of the hammer head is (the great axe's is 9). */
const HEAD_PAST_HAND = 12
/** Half the head's size along the haft, and half its size across it (the axe's blades reach 7.8 across). */
const HEAD_HALF_ALONG = 3.5
const HEAD_HALF_ACROSS = 9

/**
 * The four beats of the smash, one per frame of the swing row (see the list at
 * the top). `dir` is the way the haft points from the front hand to the head
 * (as [right, down]), `back` how much haft sticks out behind the hand, and
 * `behindHead` true when the haft passes behind the hero's head (the arm is
 * raised behind it in those frames, so the haft near it is wiped off the head).
 * `headOnTop` draws the hammer's head after that wipe, so it shows over the
 * top of the hero's head; `swoosh` and `dust` add the streaks or the dust.
 */
const SMASH_HOLDS = [
  // 1. Wound up: hauled back over the shoulder, the head hanging down behind the back.
  { dir: [-0.8, 0.6], back: 4, behindHead: true },
  // 2. The top: raised straight up as high as it goes, the haft behind the head and the
  //    hammer's head held up over the top of it.
  { dir: [-0.12, -1], back: 4, behindHead: true, headOnTop: true },
  // 3. The smash: whipped forward and down past the face, nearly level, a swoosh behind it.
  { dir: [1, 0.2], back: 10, behindHead: false, swoosh: true },
  // 4. The impact: the head driven down onto the ground in front, dust kicked up.
  { dir: [0.8, 0.55], back: 10, behindHead: false, dust: true },
]

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  if (row === attackRow) return drawSmashBeat(canvas, pose, SMASH_HOLDS[POSES.swing.indexOf(pose)], tier)
  const { butt, hand, dir } = carriedGrip(pose)
  const head = along(hand, dir, reachInFrame(hand, dir, HEAD_PAST_HAND, 6))
  drawHaft(canvas, butt, hand, along(head, dir, 1), dir)
  drawHead(canvas, head, dir, tier)
}

/**
 * One frame of the smash: the haft (wiped off the head when it's behind it),
 * then the head as far out as fits in the frame, then the swoosh or the dust.
 */
const drawSmashBeat = (canvas, pose, hold, tier) => {
  const hand = pose.front
  const dir = unit(hold.dir)
  const head = along(hand, dir, headReachInFrame(hand, dir, HEAD_PAST_HAND))
  drawHaft(canvas, along(hand, dir, -hold.back), hand, along(head, dir, 1), dir)
  if (hold.swoosh) drawSwoosh(canvas, pose)
  if (!hold.headOnTop) drawHead(canvas, head, dir, tier)
  // Raised behind the head: the head covers the hammer where they cross (all but a head held up over it).
  if (hold.behindHead) eraseOverHead(canvas, pose)
  if (hold.headOnTop) drawHead(canvas, head, dir, tier)
  if (hold.dust) drawDust(canvas, lowestCorner(head, dir))
}

/** A point `t` pixels from `start` along the hammer, and `side` pixels across it. */
const along = (start, [dx, dy], t, side = 0) => {
  return [start[0] + dx * t - dy * side, start[1] + dy * t + dx * side]
}

/** Carrying: one hand on the haft, which points the way the pose aims (down and forward). */
const carriedGrip = (pose) => {
  const dir = unit(pose.aim)
  return { butt: along(pose.front, dir, -8), hand: pose.front, dir }
}

/** The thick haft from the butt to the head, with a leather grip round the hand. */
const drawHaft = (canvas, butt, hand, top, dir) => {
  canvas.line(butt, top, 3, WOOD)
  canvas.line(along(hand, dir, -3), along(hand, dir, 2), 3.4, LEATHER, { edge: false })
}

/**
 * The head: a big steel block across the haft, a flat striking face at each end
 * (a little wider than the block) in the tier's colour, a gold band in the
 * middle, a shine, and on gem tiers a gem either side of the band.
 */
const drawHead = (canvas, head, dir, tier) => {
  const corner = (t, side) => along(head, dir, t, side)
  const a = HEAD_HALF_ALONG
  const w = HEAD_HALF_ACROSS
  canvas.polygon([corner(-a, w), corner(a, w), corner(a, -w), corner(-a, -w)], STEEL)
  for (const side of [1, -1]) {
    canvas.polygon([corner(-a - 1, side * (w - 2)), corner(a + 1, side * (w - 2)), corner(a + 1, side * (w + 0.5)), corner(-a - 1, side * (w + 0.5))], edgeMaterial(tier))
  }
  canvas.polygon([corner(-a, 1.2), corner(a, 1.2), corner(a, -1.2), corner(-a, -1.2)], GOLD, { edge: false })
  canvas.dots([corner(a - 1, 4).map(Math.round), corner(a - 1, 5).map(Math.round)], SHINE)
  setGems(canvas, [corner(0, 3.5), corner(0, -3.5)], tier)
}

/**
 * How far along `dir` from `start` the weapon can reach, up to `wanted`,
 * while staying `margin` pixels inside the frame. In the raised swing frames
 * the hand is near the top, so a full-length weapon would poke out of the
 * frame and be cut off; this shortens it just enough for those frames.
 */
const reachInFrame = (start, dir, wanted, margin) => {
  const inside = ([x, y]) => x >= margin && y >= margin && x <= FRAME - 1 - margin && y <= FRAME - 1 - margin
  let t = wanted
  while (t > 4 && !inside(along(start, dir, t))) t -= 0.5
  return t
}

/**
 * Like reachInFrame, but for the whole head block: how far along `dir` its
 * middle can go, up to `wanted`, with every corner of the block (and its
 * striking faces) still inside the frame. The smash frames hold the hammer
 * high or far forward, where a full-length haft would push the head out.
 */
const headReachInFrame = (hand, dir, wanted) => {
  const inside = ([x, y]) => x >= 1 && y >= 1 && x <= FRAME - 2 && y <= FRAME - 3
  const fits = (head) => headCorners(head, dir).every(inside)
  let t = wanted
  while (t > 3 && !fits(along(hand, dir, t))) t -= 0.5
  return t
}

/** The four outer corners of the head block, striking faces included. */
const headCorners = (head, dir) => {
  const a = HEAD_HALF_ALONG + 1
  const w = HEAD_HALF_ACROSS + 0.5
  return [along(head, dir, -a, w), along(head, dir, a, w), along(head, dir, a, -w), along(head, dir, -a, -w)]
}

/**
 * Wipes the hammer off the hero's head, for the raised frames where the arm is
 * behind the head: the hammer should look like it's behind the head too.
 * (The head's size matches scripts/sprites/body.mjs, like the lance's.)
 */
const eraseOverHead = (canvas, pose) => {
  const [hx, hy] = joints(pose).head
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      if (((x - hx) / 9) ** 2 + ((y - hy) / 8.5) ** 2 <= 1) canvas.pixels[y][x] = null
    }
  }
}

/**
 * Pale streaks in an arc round the front shoulder, from over the head down to
 * the hammer's head: the path it just came down, fast. They're left off the
 * hero's head, and off the frame's edge.
 */
const drawSwoosh = (canvas, pose) => {
  const [sx, sy] = joints(pose).frontShoulder
  const [hx, hy] = joints(pose).head
  const offHead = ([x, y]) => ((x - hx) / 9) ** 2 + ((y - hy) / 8.5) ** 2 > 1
  const inFrame = ([x, y]) => x >= 0 && y >= 0 && x < FRAME && y < FRAME
  for (const [radius, color] of SWOOSH_ARCS) {
    for (let degrees = -95; degrees <= -25; degrees += 4) {
      const angle = (degrees * Math.PI) / 180
      const point = [Math.round(sx + radius * Math.cos(angle)), Math.round(sy + radius * Math.sin(angle))]
      if (offHead(point) && inFrame(point)) canvas.set(point[0], point[1], color)
    }
  }
}

/** The lowest corner of the head block: where it hits the ground. */
const lowestCorner = (head, dir) => {
  return headCorners(head, dir).reduce((low, corner) => (corner[1] > low[1] ? corner : low))
}

/** A low puff of dust on the ground either side of where the head hits, and two chips flying up. */
const drawDust = (canvas, [cx, cy]) => {
  const x = Math.round(cx)
  const ground = Math.min(Math.round(cy), FRAME - 3)
  const puff = [-5, -4, -3, -2, 2, 3, 4].map((dx) => [x + dx, ground])
  const top = [-4, -3, 3].map((dx) => [x + dx, ground - 1])
  canvas.dots([...puff, ...top], DUST)
  canvas.dots([[x - 6, ground - 3], [x + 4, ground - 4]], DUST_DARK)
}

