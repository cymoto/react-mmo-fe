/**
 * A troll mortarman: a big, hunched, mud-brown troll with tusks and yellow
 * eyes, hefting a big iron hand mortar on its front shoulder (the same look
 * as the hero's mortar, scripts/sprites/weapons/mortar.mjs, only bigger).
 * It's tougher than the skeleton mortarman and hits harder.
 * Its attack: tilt the mortar up and forward off its shoulder (a mortar lobs
 * its shot high), brace, fire with an orange flash as the tube kicks back a
 * pixel, then a puff of grey smoke rolls up out of the muzzle. Its feet
 * never move, because a mortarman can't walk and shoot in the same turn.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { bend, material, tint } from '../frame.mjs'
import { drawHandMortar, drawMortarSmoke, drawMuzzleFlash, gripOn, kickedBack } from './parts/hand-mortar.mjs'

export const id = 'troll_mortarman'

/** How much bigger the troll's mortar is than a skeleton's. */
const BIG = 1.35

/** Up and forward, the way the tube points while shooting. */
const LOB = [0.72, -0.7]

/** Puts the back fist under the back end of the tube and the front fist under its middle. */
const withFistsOnMortar = (pose) => {
  return { ...pose, back: gripOn(pose.mortar, -5), front: gripOn(pose.mortar, 1) }
}

/**
 * Its own poses (a troll isn't built like the heroes, so it doesn't use POSES):
 * - bob: how far its body sinks (breathing, bracing),
 * - mortar: where the tube's middle is, which way it points and how big it is
 *   (see parts/hand-mortar.mjs),
 * - shot: 'flash' in the frame it fires, 'smoke' just after, or nothing.
 * The fists are worked out from the mortar (see withFistsOnMortar), so they always hold it.
 */
const IDLE = [0, 0, 1, 1].map((bob) => withFistsOnMortar({ bob, mortar: { middle: [34, 17 + bob], aim: [0.25, -1], size: BIG } }))

const ATTACK = [
  // Tilting the mortar up and forward off its shoulder.
  withFistsOnMortar({ bob: 0, mortar: { middle: [33, 19], aim: [0.55, -0.85], size: BIG } }),
  // Braced: it sinks a little and holds the tube still at its lobbing angle.
  withFistsOnMortar({ bob: 1, mortar: { middle: [32, 21], aim: LOB, size: BIG } }),
  // Boom: the flash, and the tube kicks back a pixel.
  withFistsOnMortar({ bob: 1, mortar: kickedBack({ middle: [32, 21], aim: LOB, size: BIG }), shot: 'flash' }),
  // Smoke rolls up out of the muzzle as it steadies again.
  withFistsOnMortar({ bob: 1, mortar: { middle: [32, 21], aim: LOB, size: BIG }, shot: 'smoke' }),
]

export const rows = { idle: IDLE, attack: ATTACK }

const SKIN = material('#8c6e4a')
const BACK_SKIN = material(tint('#8c6e4a', -0.18))
const BROW = material(tint('#8c6e4a', -0.4))
const WART = tint('#8c6e4a', -0.3)
const TUSK = material('#ece6d2')
const EYE = '#facc15'
const LOINCLOTH = material('#4a3a2a')
const PAD = material('#7a4a2c')

export const draw = (canvas, pose) => {
  const b = pose.bob
  const shoulders = { back: [15, 24 + b], front: [30, 23 + b] }
  drawArm(canvas, shoulders.back, pose.back, BACK_SKIN)
  drawFist(canvas, pose.back, BACK_SKIN)
  drawLegs(canvas, b)
  drawBody(canvas, b)
  drawHead(canvas, [23, 15 + b])
  drawShoulderPad(canvas, shoulders.front)
  // The front arm reaches round behind the tube, and only its fist shows over it.
  drawArm(canvas, shoulders.front, pose.front, SKIN)
  drawHandMortar(canvas, pose.mortar)
  drawFist(canvas, pose.front, SKIN)
  if (pose.shot === 'flash') drawMuzzleFlash(canvas, pose.mortar)
  if (pose.shot === 'smoke') drawMortarSmoke(canvas, pose.mortar)
}

/** Two short, thick legs planted wide, with big flat feet (they never move). */
const drawLegs = (canvas, b) => {
  for (const [hip, foot] of [[[18, 36 + b], [16, 44]], [[29, 36 + b], [31, 44]]]) {
    canvas.line(hip, foot, 7, SKIN)
    canvas.rect(foot[0] - 4, 44, foot[0] + 4, 46, BROW)
  }
}

/** The big round hunched body, a couple of warts, and a ragged loincloth. */
const drawBody = (canvas, b) => {
  canvas.ellipse(23, 29 + b, 12, 10, SKIN)
  canvas.dots([[17, 25 + b], [18, 25 + b], [26, 31 + b]], WART)
  canvas.polygon([[13, 34 + b], [33, 34 + b], [32, 39 + b], [28, 37 + b], [24, 40 + b], [20, 37 + b], [15, 39 + b]], LOINCLOTH)
}

/** A small head hunched between the shoulders: a heavy brow, yellow eyes and two tusks. */
const drawHead = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 6.5, 5.5, SKIN)
  canvas.rect(x - 4, y - 2, x + 5, y - 1, BROW, { edge: false })
  canvas.dots([[x, y], [x + 3, y]], EYE)
  for (const tx of [x - 1, x + 3]) canvas.polygon([[tx, y + 5], [tx + 0.5, y + 2], [tx + 2, y + 5]], TUSK, { edge: false })
  canvas.dots([[x - 3, y - 4]], tint(SKIN.base, 0.4))
}

/** A leather pad on the front shoulder, where the heavy tube rests. */
const drawShoulderPad = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 4.5, 3.5, PAD)
}

/** A thick arm from the shoulder to the fist, bent a little at the elbow (the fist is drawn on its own). */
const drawArm = (canvas, shoulder, fist, skin) => {
  const elbow = bend(shoulder, fist, [0, 2])
  canvas.line(shoulder, elbow, 6, skin)
  canvas.line(elbow, fist, 5.5, skin)
}

/** A big round fist. */
const drawFist = (canvas, [x, y], skin) => {
  canvas.ellipse(x, y, 3, 3, skin)
}
