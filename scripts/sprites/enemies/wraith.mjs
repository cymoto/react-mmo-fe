/**
 * A wraith: a floating, pale blue hooded ghost with no legs, just a ragged,
 * wispy hem (the colours of public/art/enemies/wraith.svg). It drains life
 * from up to 3 tiles away.
 * Its attack: it draws its arm back, reaches out, and a pale stream pulls
 * red motes of life from the right edge of the frame back into its hand
 * (the hand eases back as it pulls).
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { bend, material, tint } from '../frame.mjs'

export const id = 'wraith'

/**
 * Its own poses (a ghost has no legs, so it doesn't use POSES):
 * - bob: how high it floats (bigger is lower), so it drifts up and down,
 * - front / back: where its front and back hands are,
 * - hem: which way the ragged hem is waving (it ripples from frame to frame),
 * - drain: 0 no stream, 1 the stream starts, 2 it's pulling hard.
 */
const IDLE = [0, 1, 2, 1].map((bob, i) => ({ bob, front: [34, 28 + bob], back: [15, 28 + bob], hem: i, drain: 0 }))

const ATTACK = [
  { bob: 1, front: [27, 25], back: [15, 27], hem: 0, drain: 0 },
  { bob: 0, front: [36, 19], back: [16, 26], hem: 1, drain: 0 },
  { bob: 0, front: [34, 19], back: [16, 26], hem: 2, drain: 1 },
  { bob: 1, front: [33, 20], back: [16, 27], hem: 3, drain: 2 },
]

export const rows = { idle: IDLE, attack: ATTACK }

const MIST = material('#a5b4fc')
const PALE = material('#c7d2fe')
const GLOW = '#eef2ff'
const HOLLOW = { base: '#15121e', light: '#15121e', shade: '#15121e', edge: '#15121e' }
const LIFE = '#f87171'

/** How many pixels above the ground it floats, so there's a gap under its hem. */
const FLOAT = 3

export const draw = (canvas, pose) => {
  const b = pose.bob - FLOAT
  const mist = pose.drain === 2 ? material(tint(MIST.base, 0.2)) : MIST
  drawArm(canvas, [19, 22 + b], pose.back, material(tint(PALE.base, -0.15)))
  drawBody(canvas, b, pose.hem, mist)
  drawHood(canvas, [25, 14 + b], mist)
  drawArm(canvas, [29, 22 + b], pose.front, PALE)
  if (pose.drain) drawDrainStream(canvas, pose.front, pose.drain)
}

/** The body: a robe that widens downward and ends in a ragged hem instead of legs. */
const drawBody = (canvas, b, hem, mist) => {
  canvas.polygon([[18, 20 + b], [31, 20 + b], [34, 37 + b], ...raggedHem(b, hem), [14, 37 + b]], mist)
  canvas.line([21, 26 + b], [19, 36 + b], 1, material(mist.shade), { edge: false })
  // A few wisps trailing off below the hem.
  const wisps = [[17, 43], [24, 44], [31, 43]]
  canvas.dots(wisps.map(([x, y], i) => [x + ((hem + i) % 2), y + b + FLOAT]), tint(MIST.base, 0.3))
}

/** The hem's points from right to left: long and short tatters, shifted each frame so they ripple. */
const raggedHem = (b, hem) => {
  const points = []
  for (let i = 0; i <= 8; i++) {
    const long = (i + hem) % 2 === 0
    points.push([34 - i * 2.5, (long ? 43 : 39) + b])
  }
  return points
}

/** The hood with a pale face inside it: hollow eyes and an open mouth, and a glint of light on top. */
const drawHood = (canvas, [x, y], mist) => {
  canvas.ellipse(x, y, 8.5, 8, mist)
  canvas.ellipse(x + 2, y + 1, 4.5, 5, PALE)
  canvas.ellipse(x + 1, y, 1.2, 1.6, HOLLOW, { edge: false })
  canvas.ellipse(x + 4, y, 1.2, 1.6, HOLLOW, { edge: false })
  canvas.ellipse(x + 3, y + 4, 1, 1.2, HOLLOW, { edge: false })
  canvas.dots([[x - 4, y - 6], [x - 5, y - 5]], GLOW)
}

/** A wispy arm from the shoulder to a bony, clawed hand. */
const drawArm = (canvas, shoulder, hand, mat) => {
  const elbow = bend(shoulder, hand, [0, 1])
  canvas.line(shoulder, elbow, 3.5, mat)
  canvas.line(elbow, hand, 3, mat)
  const [hx, hy] = hand
  canvas.dots([[hx + 2, hy - 1], [hx + 2, hy + 1], [hx + 1, hy + 2]], GLOW)
}

/**
 * The life drain: a pale wavy stream from the hand to the edge of the frame,
 * where its target stands, with red motes of life riding it back to the hand.
 * At strength 2 the stream is thicker and the motes are nearer the hand.
 */
const drawDrainStream = (canvas, [hx, hy], strength) => {
  const start = hx + 3
  const waveAt = (x) => hy + Math.round(Math.sin((x - start) * 0.7 + strength) * 1.5)
  for (let x = start; x < 48; x++) {
    canvas.set(x, waveAt(x), GLOW)
    canvas.set(x, waveAt(x) + 1, tint(PALE.base, 0.2))
    if (strength === 2) canvas.set(x, waveAt(x) - 1, tint(PALE.base, 0.2))
  }
  const motes = strength === 1 ? [43, 46] : [40, 44]
  for (const x of motes) canvas.dots([[x, waveAt(x)], [x + 1, waveAt(x)], [x, waveAt(x) + 1], [x + 1, waveAt(x) + 1]], LIFE)
  // A soft glow in the palm where the life arrives.
  canvas.dots([[hx + 1, hy], [hx + 2, hy - 1], [hx + 2, hy + 1]], strength === 2 ? LIFE : GLOW)
}
