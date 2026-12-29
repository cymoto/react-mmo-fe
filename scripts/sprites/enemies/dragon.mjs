/**
 * Naeruhn, the dragon boss: a big red dragon that fills its whole frame. A
 * long tail curling behind, two bat wings raised over its back, a gold belly,
 * a horned head on a long neck, and black claws.
 *
 * It has three rows instead of the usual two:
 * - idle: breathing slowly, the wings rising and falling a little,
 * - attack (its claws): the front claw rises, then rakes down with three red streaks,
 * - breathe (its flame breath): the head rears back, then a stream of fire
 *   pours from its open jaws. draw-sprite-sheets.mjs adds this row after the
 *   usual ones, just for the dragon's sheet (see `rows` below).
 *
 * Its pose fields are its own (not the hero joints):
 * - bob: how far the body sinks (0 or 1),
 * - wing: how high the wing tips are lifted (bigger is higher),
 * - head: where the head is, [x, y],
 * - jaw: how wide the mouth is open (0 shut),
 * - claw: where the front foot is, [x, y],
 * - streaks: true on the frame its claws rake, fire: how far the flame reaches (0 none).
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { material } from '../frame.mjs'

export const id = 'dragon'

const SCALE = material('#b91c1c')
const DARK_SCALE = material('#7f1d1d')
const WING = material('#991b1b')
const MEMBRANE = material('#dc2626')
const BELLY = material('#e8b04a')
const HORN = material('#e7dcc0')
const CLAW = material('#1f1a24')
const EYE = '#fde047'
const STREAK = material('#fca5a5')
const FIRE_OUTER = material('#ea580c')
const FIRE_MIDDLE = material('#f59e0b')
const FIRE_CORE = '#fef3c7'

/** The head where it rests, and the front foot planted on the ground. */
const HEAD = [38, 12]
const FOOT = [31, 45]

/** The head: a long snout, two swept-back horns, a yellow eye, and jaws that open by `jaw` pixels. */
const head = (canvas, [x, y], jaw) => {
  canvas.line([x - 2, y - 2], [x - 7, y - 6], 2.2, HORN)
  canvas.line([x - 7, y - 6], [x - 10, y - 7], 1.2, HORN)
  canvas.ellipse(x, y, 4.5, 3.5, SCALE)
  canvas.polygon([[x + 2, y - 2], [x + 9, y], [x + 9, y + 2], [x + 2, y + 2]], SCALE)
  if (jaw > 0) {
    canvas.polygon([[x + 1, y + 2], [x + 9, y + 2 + jaw], [x + 8, y + 3 + jaw], [x + 1, y + 4]], DARK_SCALE)
    canvas.rect(x + 2, y + 2, x + 8, y + 1 + jaw, material('#3b0a0a'), { edge: false })
  }
  canvas.dots([[x, y - 1]], EYE)
  canvas.dots([[x + 8, y]], DARK_SCALE.edge)
}

const IDLE = [0, 0, 1, 1].map((bob, i) => ({ bob, wing: [2, 3, 2, 1][i], head: [HEAD[0], HEAD[1] + bob], jaw: 0, claw: FOOT, fire: 0 }))

/** The claws: the foot goes up, swings high and forward, rakes down (with the streaks), then lands. */
const CLAWS = [
  { bob: 0, wing: 3, head: [37, 11], jaw: 0, claw: [33, 30], fire: 0 },
  { bob: 0, wing: 4, head: [38, 10], jaw: 1, claw: [40, 24], fire: 0 },
  { bob: 1, wing: 2, head: [39, 12], jaw: 1, claw: [44, 38], fire: 0, streaks: true },
  { bob: 1, wing: 1, head: [38, 13], jaw: 0, claw: [36, 44], fire: 0 },
]

/** The breath: rearing back, jaws opening, then the fire pours out to the edge of the frame. */
const BREATH = [
  { bob: 0, wing: 4, head: [33, 8], jaw: 1, claw: FOOT, fire: 0 },
  { bob: 0, wing: 3, head: [31, 14], jaw: 2, claw: FOOT, fire: 4 },
  { bob: 1, wing: 2, head: [30, 16], jaw: 3, claw: FOOT, fire: 9 },
  { bob: 1, wing: 2, head: [30, 16], jaw: 3, claw: FOOT, fire: 9, flicker: true },
]

export const rows = { idle: IDLE, attack: CLAWS, breathe: BREATH }

export const draw = (canvas, pose) => {
  const b = pose.bob
  farWing(canvas, b, pose.wing)
  tail(canvas, b)
  backLeg(canvas, b)
  body(canvas, b)
  nearWing(canvas, b, pose.wing)
  neck(canvas, b, pose.head)
  head(canvas, pose.head, pose.jaw)
  frontLeg(canvas, b, pose.claw)
  if (pose.streaks) clawStreaks(canvas, pose.claw)
  if (pose.fire) flames(canvas, pose.head, pose.fire, pose.flicker)
}

// ---------------------------------------------------------------------------
// The body
// ---------------------------------------------------------------------------

/** A long tail curling away behind it, with a spade-shaped tip. */
const tail = (canvas, b) => {
  canvas.line([14, 34 + b], [7, 38], 5, SCALE)
  canvas.line([7, 38], [3, 44], 3.5, SCALE)
  canvas.line([3, 44], [8, 46], 2.5, SCALE)
  canvas.polygon([[8, 44], [13, 45], [9, 47]], DARK_SCALE)
}

/** The big round body, its gold belly plates and a row of spikes along the back. */
const body = (canvas, b) => {
  canvas.ellipse(22, 33 + b, 11, 8, SCALE)
  canvas.ellipse(25, 37 + b, 7, 4, BELLY, { edge: false })
  for (const x of [20, 23, 26, 29]) canvas.dots([[x, 36 + b], [x, 38 + b]], BELLY.shade)
  for (const [x, y] of [[13, 27], [17, 25], [21, 24.5], [25, 25]]) canvas.polygon([[x - 1.5, y + b + 1], [x, y + b - 2], [x + 1.5, y + b + 1]], DARK_SCALE)
}

/** The leg at the back, thick, with black claws. */
const backLeg = (canvas, b) => {
  canvas.line([16, 36 + b], [14, 45], 5, DARK_SCALE)
  claws(canvas, [14, 46])
}

/** The front leg, which reaches out when it strikes. */
const frontLeg = (canvas, b, foot) => {
  canvas.line([28, 35 + b], foot, 4.5, SCALE)
  claws(canvas, [foot[0], foot[1] + 1])
}

/** Three black claws at a foot. */
const claws = (canvas, [x, y]) => {
  canvas.polygon([[x - 3, y - 1], [x + 3, y - 1], [x + 4, y + 1], [x - 3, y + 1]], CLAW)
}

/** A long neck from the shoulders up to the head. */
const neck = (canvas, b, [hx, hy]) => {
  canvas.line([28, 30 + b], [hx - 3, hy + 3], 5, SCALE)
  canvas.line([29, 31 + b], [hx - 2, hy + 5], 2, BELLY, { edge: false })
}

// ---------------------------------------------------------------------------
// The wings
// ---------------------------------------------------------------------------

/** The wing on the far side: darker, peeking out behind the near one. */
const farWing = (canvas, b, lift) => {
  canvas.polygon([[22, 28 + b], [27, 4 - lift], [35, 10 - lift], [31, 26 + b]], DARK_SCALE)
}

/** The near wing: a bony arm up to a hooked tip, with the skin stretched in scallops below it. */
const nearWing = (canvas, b, lift) => {
  const tip = [5, 3 - lift]
  canvas.polygon([[22, 28 + b], [19, 7 - lift], tip, [6, 16 - lift], [11, 22], [16, 27 + b]], MEMBRANE)
  canvas.line([22, 28 + b], [19, 7 - lift], 2, WING)
  canvas.line([19, 7 - lift], tip, 2, WING)
  for (const end of [[6, 16 - lift], [11, 22]]) canvas.line([19, 7 - lift], end, 1, WING, { edge: false })
  canvas.polygon([[tip[0], tip[1]], [tip[0] - 2, tip[1] - 1], [tip[0] + 1, tip[1] + 1]], HORN)
}

// ---------------------------------------------------------------------------
// The attacks
// ---------------------------------------------------------------------------

/** Three pale red streaks where the claws just raked. */
const clawStreaks = (canvas, [x, y]) => {
  for (let i = -1; i <= 1; i++) canvas.line([x - 5 + i * 3, y - 14], [x + 2 + i * 3, y - 2], 1, STREAK, { edge: false })
}

/** The fire: a cone from the open jaws, `reach` pixels long, white-hot inside, with ragged tongues of flame at its edges. */
const flames = (canvas, [x, y], reach, flicker) => {
  const mouth = [x + 9, y + 3]
  const end = Math.min(47, mouth[0] + reach)
  const spread = reach > 5 ? 8 : 3
  const wobble = flicker ? 1 : 0
  canvas.polygon([mouth, [end, mouth[1] - spread - wobble], [end, mouth[1] + spread + 2]], FIRE_OUTER, { edge: false })
  canvas.polygon([mouth, [end, mouth[1] - spread + 2], [end, mouth[1] + spread - wobble]], FIRE_MIDDLE, { edge: false })
  canvas.line(mouth, [end, mouth[1] + 1], 1.5, { base: FIRE_CORE, light: FIRE_CORE, shade: FIRE_CORE, edge: FIRE_CORE }, { edge: false })
  if (reach > 5) flameTongues(canvas, mouth, end, spread, flicker)
}

/** Little licks of flame sticking out of the cone's edges and sparks beyond it; they swap places when it flickers. */
const flameTongues = (canvas, mouth, end, spread, flicker) => {
  const shift = flicker ? 2 : 0
  for (const along of [0.45, 0.75]) {
    const tx = Math.round(mouth[0] + (end - mouth[0]) * along)
    const half = Math.round(spread * along)
    canvas.dots([[tx - shift, mouth[1] - half - 1], [tx + 1 - shift, mouth[1] + half + 3]], FIRE_OUTER.base)
    canvas.dots([[tx + shift, mouth[1] - half - 2]], FIRE_MIDDLE.light)
  }
  canvas.dots([[end - 1, mouth[1] - spread - 2 + shift], [end, mouth[1] + spread + 3 - shift]], FIRE_CORE)
}
