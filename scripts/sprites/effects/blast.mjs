/**
 * A blast: a powder keg blowing up (and a mortar shell landing). Bigger and
 * dirtier than a Fireball's burst: a white flash, a ball of fire with black
 * smoke, splinters flying out, then a cloud of smoke.
 */
import { disc, noise, oval } from './parts/shapes.mjs'

export const id = 'blast'
export const frames = 4
export const size = 48

const C = 24

export const draw = (canvas, frame) => {
  if (frame === 0) {
    disc(canvas, C, 30, 10, '#f59e0b')
    disc(canvas, C, 30, 6, '#ffffff')
  } else if (frame === 1) {
    disc(canvas, C, 26, 19, '#1f2937')
    disc(canvas, C, 27, 16, '#dc2626')
    disc(canvas, C, 28, 11, '#f97316')
    disc(canvas, C, 29, 6, '#fde68a')
    splinters(canvas, 18)
  } else if (frame === 2) {
    oval(canvas, C, 22, 21, 17, '#374151')
    oval(canvas, C, 26, 14, 11, '#b91c1c')
    oval(canvas, C, 28, 7, 6, '#f97316')
    splinters(canvas, 22)
  } else {
    oval(canvas, C - 6, 20, 10, 8, '#4b5563')
    oval(canvas, C + 7, 18, 9, 7, '#6b7280')
    oval(canvas, C, 28, 13, 7, '#374151')
  }
}

/** Bits of wood flying out of the fire. */
const splinters = (canvas, reach) => {
  for (let i = 0; i < 12; i++) {
    const angle = noise(i + 3) * Math.PI * 2
    const d = reach * (0.8 + noise(i + 40) * 0.2)
    const x = Math.round(C + Math.cos(angle) * d)
    const y = Math.round(26 + Math.sin(angle) * d)
    canvas.dots([[x, y], [x + 1, y]], '#92400e')
  }
}
