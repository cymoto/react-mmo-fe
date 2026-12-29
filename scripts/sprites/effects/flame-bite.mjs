/**
 * A fire drake's bite, played once on the one bitten: the jaws open, snap
 * shut, a burst of fire flares out of the bite, then embers and smoke drift up.
 */
import { C, fangs } from './parts/bite.mjs'
import { disc, noise } from './parts/shapes.mjs'

export const id = 'flame-bite'
export const frames = 4
export const size = 32

export const draw = (canvas, frame) => {
  if (frame === 0) return fangs(canvas, 9)
  if (frame === 1) {
    disc(canvas, C, C, 4, '#f97316')
    return fangs(canvas, 3)
  }
  if (frame === 2) {
    flames(canvas, 13)
    disc(canvas, C, C, 10, '#ea580c')
    disc(canvas, C, C, 7, '#fbbf24')
    return disc(canvas, C, C, 3, '#fff7d6')
  }
  disc(canvas, C, C - 3, 6, '#4b5563')
  embers(canvas)
}

/** Tongues of flame licking out around the burst. */
const flames = (canvas, reach) => {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + noise(i) * 0.4
    for (let d = 6; d <= reach; d++) canvas.set(Math.round(C + Math.cos(angle) * d), Math.round(C + Math.sin(angle) * d), d > reach - 3 ? '#dc2626' : '#f97316')
  }
}

/** A few sparks rising from where the bite landed. */
const embers = (canvas) => {
  for (let i = 0; i < 7; i++) canvas.set(C - 8 + Math.round(noise(i + 20) * 16), 4 + Math.round(noise(i + 40) * 14), i % 2 ? '#fde68a' : '#fb923c')
}
