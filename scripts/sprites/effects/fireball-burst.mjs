/**
 * Fireball's explosion, played once on each target it hits: a white flash,
 * a big ball of fire, a ring of flame spreading out, then dark smoke.
 */
import { disc, noise, ring } from './parts/shapes.mjs'

export const id = 'fireball-burst'
export const frames = 4
export const size = 48

const C = 24

export const draw = (canvas, frame) => {
  if (frame === 0) {
    disc(canvas, C, C, 9, '#f97316')
    disc(canvas, C, C, 6, '#fde68a')
    disc(canvas, C, C, 3, '#ffffff')
  } else if (frame === 1) {
    disc(canvas, C, C, 17, '#b91c1c')
    disc(canvas, C, C, 13, '#f97316')
    disc(canvas, C, C, 8, '#fbbf24')
    disc(canvas, C, C, 4, '#fff7d6')
  } else if (frame === 2) {
    ring(canvas, C, C, 22, 6, '#c2410c')
    ring(canvas, C, C, 18, 4, '#f59e0b')
    disc(canvas, C, C, 9, '#7c2d12')
    embers(canvas, 20)
  } else {
    ring(canvas, C, C, 23, 5, '#4b5563')
    disc(canvas, C, C, 8, '#374151')
    embers(canvas, 22)
  }
}

/** A few flying sparks around the edge. */
const embers = (canvas, reach) => {
  for (let i = 0; i < 10; i++) {
    const angle = noise(i) * Math.PI * 2
    const d = reach * (0.7 + noise(i + 50) * 0.3)
    canvas.set(Math.round(C + Math.cos(angle) * d), Math.round(C + Math.sin(angle) * d), '#fde68a')
  }
}
