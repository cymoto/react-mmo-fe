/**
 * Dr Warmachine's flamethrower: a roaring jet of fire from left to right
 * across the whole frame, thin at the nozzle (left) and billowing wide where
 * it hits (right), with a white-hot core. Each frame the flames lick a
 * different way. The game stretches this frame across from the war machine
 * to each hero it burns (a 'beam', like Lightning Bolt), so draw it edge to edge.
 */
import { disc, noise } from './parts/shapes.mjs'

export const id = 'flame-jet'
export const frames = 4
export const size = 32

const MIDDLE = 16
/** The fire's colours from the outside in: dark red, orange, yellow, then white-hot. */
const LAYERS = [
  { color: '#b91c1c', share: 1 },
  { color: '#f97316', share: 0.72 },
  { color: '#fbbf24', share: 0.45 },
  { color: '#fff7d6', share: 0.2 },
]

export const draw = (canvas, frame) => {
  for (const layer of LAYERS) {
    for (let x = 0; x < 32; x++) disc(canvas, x, MIDDLE + wobble(frame, x), halfWidth(frame, x) * layer.share, layer.color)
  }
  embers(canvas, frame)
}

/** How wide the jet is at this x: about 1 pixel at the nozzle, growing to about 10 at the far end, flickering by frame. */
const halfWidth = (frame, x) => {
  const flicker = (noise(frame * 40 + Math.floor(x / 4)) - 0.5) * 2
  return 1 + (x / 31) * 9 + flicker
}

/** How far the jet's middle drifts up or down at this x (more at the far end). */
const wobble = (frame, x) => {
  return Math.round(Math.sin(x / 5 + frame * 1.6) * (x / 31) * 2.5)
}

/** Sparks flying off the top and bottom of the jet. */
const embers = (canvas, frame) => {
  for (let i = 0; i < 6; i++) {
    const x = Math.round(10 + noise(frame * 13 + i) * 21)
    const side = noise(frame * 3 + i + 50) > 0.5 ? 1 : -1
    canvas.set(x, MIDDLE + side * Math.round(halfWidth(frame, x) + 2 + noise(i + frame) * 3), '#fde68a')
  }
}
