/**
 * A grave worm: a big segmented worm bursting out of a dirt mound, with a
 * round mouth full of teeth. In idle it sways; its attack rises up and rears
 * back with its mouth opening (wind-up), lunges forward with its mouth wide,
 * then snaps it shut (the hit) in a spray of dirt.
 *
 * A worm has no arms or legs, so this file has its own kind of pose: where
 * its head is and how its body curves (see worm() below).
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { material, tint } from '../frame.mjs'

export const id = 'grave_worm'

// Colours from the still picture (public/art/enemies/grave_worm.svg).
const SKIN = material('#b45309')
const MOUTH_RIM = material('#7c2d12')
const THROAT = material('#15121e')
const TOOTH = '#f4f1e6'
const DIRT = material('#5a3e22')
const DIRT_BITS = '#8a6a48'

/** Where the worm comes out of the ground. */
const BASE = [20, 42]
const SEGMENTS = 7

/**
 * A worm pose:
 * - head: where the head is.
 * - bow: the point the body curves toward on its way from the ground to the head.
 * - mouth: 0 for shut up to 1 for wide open.
 * - bite: true on the frame the mouth snaps shut.
 */
const worm = (head, bow, mouth = 0.2, bite = false) => {
  return { head, bow, mouth, bite }
}

const IDLE = [
  worm([28, 16], [28, 30]),
  worm([29, 15], [26, 29]),
  worm([28, 16], [24, 30]),
  worm([27, 17], [26, 31]),
]

const STRIKE = [
  // Rises up tall...
  worm([22, 9], [30, 26], 0.4),
  // ...and rears back with its mouth opening (the wind-up).
  worm([18, 9], [33, 22], 1),
  // Lunges forward and down, mouth wide.
  worm([37, 22], [24, 18], 1),
  // The hit: the mouth snaps shut and dirt flies.
  worm([38, 25], [26, 20], 0, true),
]

export const rows = { idle: IDLE, attack: STRIKE }

export const draw = (canvas, pose) => {
  canvas.ellipse(BASE[0], 44, 14, 4, DIRT)
  body(canvas, pose)
  wormHead(canvas, pose)
  // A lip of dirt in front of where it comes out, so it looks like it bursts from the ground.
  canvas.ellipse(BASE[0], 45.5, 9, 2.5, DIRT)
  canvas.dots([[BASE[0] - 6, 44], [BASE[0] + 4, 45], [BASE[0] - 1, 46]], DIRT_BITS)
  if (pose.bite) dirtSpray(canvas, pose.head)
}

/**
 * The body: round segments along a curve from the ground to the head, each a
 * little thinner than the last. Each one's dark rim shows where the segments meet.
 */
const body = (canvas, pose) => {
  for (let i = 0; i < SEGMENTS; i++) {
    const [x, y] = curvePoint(BASE, pose.bow, pose.head, i / SEGMENTS)
    const size = 5.5 - i * 0.25
    canvas.ellipse(x, y, size, size * 0.9, SKIN)
    canvas.dots([[Math.round(x - size / 2), Math.round(y - size / 2)]], tint(SKIN.base, 0.45))
  }
}

/**
 * A point partway (t from 0 to 1) along a smooth curve from `start` to `end`
 * that bends toward `bow` (a quadratic Bézier curve, the kind drawing apps use).
 */
const curvePoint = (start, bow, end, t) => {
  const mix = (a, b, c) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c
  return [mix(start[0], bow[0], end[0]), mix(start[1], bow[1], end[1])]
}

/** The head: a round end with a ring-shaped mouth on its front, open as wide as the pose says. */
const wormHead = (canvas, { head: [x, y], mouth }) => {
  canvas.ellipse(x, y, 4.5, 4.5, SKIN)
  const [mx, my] = [x + 3, y]
  const open = 1.2 + mouth * 2
  canvas.ellipse(mx, my, open + 1.5, open + 1.8, MOUTH_RIM)
  canvas.ellipse(mx + 0.5, my, open, open + 0.3, THROAT, { edge: false })
  // Teeth around the inside of the mouth.
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 * i) / 6
    canvas.dots([[Math.round(mx + 0.5 + Math.cos(angle) * open), Math.round(my + Math.sin(angle) * open)]], TOOTH)
  }
}

/** Clods of dirt and a white snap flash where the mouth shuts. */
const dirtSpray = (canvas, [x, y]) => {
  canvas.dots([[x + 9, y - 3], [x + 8, y - 4], [x + 9, y + 3], [x + 8, y + 4]], '#ffffff')
  for (const [dx, dy] of [[-14, 12], [-10, 9], [-4, 14], [6, 15], [2, 11]]) canvas.ellipse(x + dx, y + dy, 1, 1, DIRT, { edge: false })
}
