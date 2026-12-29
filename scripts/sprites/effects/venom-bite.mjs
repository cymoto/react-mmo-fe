/**
 * A poison drake's bite, played once on the one bitten: the jaws open, snap
 * shut, green venom splashes out of the bite, then drips down.
 */
import { C, fangs } from './parts/bite.mjs'
import { disc, noise, oval } from './parts/shapes.mjs'

export const id = 'venom-bite'
export const frames = 4
export const size = 32

export const draw = (canvas, frame) => {
  if (frame === 0) return fangs(canvas, 9)
  if (frame === 1) {
    disc(canvas, C, C, 4, '#84cc16')
    return fangs(canvas, 3)
  }
  if (frame === 2) {
    splash(canvas)
    disc(canvas, C, C, 6, '#65a30d')
    return disc(canvas, C, C, 3, '#bef264')
  }
  for (let i = 0; i < 5; i++) drip(canvas, 7 + i * 4 + Math.round(noise(i) * 2), 14 + Math.round(noise(i + 9) * 8))
}

/** Blobs of venom thrown out around the bite. */
const splash = (canvas) => {
  for (let i = 0; i < 9; i++) {
    const angle = noise(i + 3) * Math.PI * 2
    const d = 8 + noise(i + 30) * 6
    disc(canvas, C + Math.cos(angle) * d, C + Math.sin(angle) * d, 1.5, i % 3 ? '#84cc16' : '#d9f99d')
  }
}

/** One drop running down: a short streak with a round drop at the bottom. */
const drip = (canvas, x, y) => {
  for (let dy = 0; dy < 3; dy++) canvas.set(x, y + dy, '#65a30d')
  oval(canvas, x + 0.5, y + 4, 1.2, 1.5, '#a3e635')
}
