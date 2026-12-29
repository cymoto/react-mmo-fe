/**
 * A bog slime: a green blob of goo with two big eyes, a shine and a few drips.
 * In idle it wobbles (a little wider, then a little taller). Its attack
 * squashes down flat (wind-up), springs up and forward, and splats onto its
 * target with goo flying (the hit), then settles back into shape.
 *
 * A blob has no arms or legs, so this file has its own kind of pose: where
 * the blob is and how wide and tall it is (see blob() below).
 * Drawn facing right; the sheet is mirrored so it faces left.
 */
import { material } from '../frame.mjs'

export const id = 'bog_slime'

// Colours from the still picture (public/art/enemies/bog_slime.svg).
const SLIME = material('#65a30d')
const SHINE = material('#bef264')
const EYE_WHITE = material('#f7fee7')
const PUPIL = '#15121e'
const MOUTH = material('#365314')

const GROUND = 45

/**
 * A slime pose:
 * - x: where the middle of the blob is.
 * - width, height: half its width and its whole height, in pixels.
 * - lift: how far off the ground it is (when it jumps).
 * - squint: true when it scrunches its eyes (squashing down to spring).
 * - splat: true on the hit frame, when goo flies off the front.
 */
const blob = (x, width, height, { lift = 0, squint = false, splat = false } = {}) => {
  return { x, width, height, lift, squint, splat }
}

const IDLE = [blob(22, 14, 22), blob(22, 15, 21), blob(22, 14, 22), blob(22, 13, 23)]

const POUNCE = [
  // Squashes down flat, ready to spring.
  blob(21, 17, 14, { squint: true }),
  // Springs up and forward, stretched tall.
  blob(26, 11, 25, { lift: 4 }),
  // The hit: splats forward, wide and low, goo flying.
  blob(28, 15, 16, { splat: true }),
  // Settles back into shape.
  blob(25, 14, 21),
]

export const rows = { idle: IDLE, attack: POUNCE }

export const draw = (canvas, pose) => {
  const bottom = GROUND - pose.lift
  const top = bottom - pose.height
  goo(canvas, pose, bottom)
  face(canvas, pose, top)
  canvas.ellipse(pose.x - pose.width * 0.5, top + pose.height * 0.22, 3, 1.5, SHINE, { edge: false })
  if (pose.splat) splatter(canvas, pose, bottom)
}

/**
 * The blob itself, as one shape so no line shows inside it: a round dome on
 * top that flares out a little at the bottom, like goo sagging. Then two drips.
 */
const goo = (canvas, { x, width, height }, bottom) => {
  const middle = bottom - height * 0.45
  const dome = []
  for (let i = 0; i <= 16; i++) {
    const angle = Math.PI + (Math.PI * i) / 16
    dome.push([x + Math.cos(angle) * width, middle + Math.sin(angle) * height * 0.55])
  }
  canvas.polygon([...dome, [x + width + 1, bottom - 2], [x + width + 1.5, bottom], [x - width - 1.5, bottom], [x - width - 1, bottom - 2]], SLIME)
  for (const dx of [-width + 2, width - 3]) canvas.ellipse(x + dx, bottom, 1.5, 1.5, SLIME)
}

/** Two big eyes looking right (or squeezed shut) and a wide dark mouth. */
const face = (canvas, { x, width, height, squint }, top) => {
  const eyeY = top + Math.max(4, height * 0.32)
  const gap = Math.min(5, width * 0.4)
  for (const ex of [x - gap + 1, x + gap + 1]) {
    if (squint) {
      canvas.rect(ex - 2, eyeY + 1, ex + 2, eyeY + 1, MOUTH, { edge: false })
    } else {
      canvas.ellipse(ex, eyeY, 3, 3.5, EYE_WHITE)
      const [px, py] = [Math.round(ex), Math.round(eyeY)]
      canvas.dots([[px, py], [px + 1, py], [px, py + 1], [px + 1, py + 1]], PUPIL)
    }
  }
  const mouthY = Math.round(eyeY + 4)
  canvas.rect(Math.round(x - 3), mouthY, Math.round(x + 4), mouthY + 1, MOUTH, { edge: false })
}

/** Blobs of goo flying off the front and a splash at the ground on the hit frame. */
const splatter = (canvas, { x, width }, bottom) => {
  const front = x + width
  for (const [dx, dy, r] of [[1, -12, 1.5], [3, -7, 1.3], [0, -17, 1.2], [3, -2, 1.5]]) canvas.ellipse(front + dx, bottom + dy, r, r, SLIME, { edge: false })
  canvas.dots([[front + 1, bottom - 13], [front + 3, bottom - 8]], SHINE.base)
}
