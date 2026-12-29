/**
 * An ice drake's bite, played once on the one bitten: the jaws open, snap
 * shut, ice shards burst out of the bite, then frost sparkles where it landed.
 */
import { C, fangs } from './parts/bite.mjs'
import { disc, thinLine, twinkle } from './parts/shapes.mjs'

export const id = 'frost-bite'
export const frames = 4
export const size = 32

export const draw = (canvas, frame) => {
  if (frame === 0) return fangs(canvas, 9, '#e0f2fe')
  if (frame === 1) {
    disc(canvas, C, C, 4, '#67e8f9')
    return fangs(canvas, 3, '#e0f2fe')
  }
  if (frame === 2) {
    shards(canvas, 14)
    disc(canvas, C, C, 6, '#a5f3fc')
    return disc(canvas, C, C, 3, '#ffffff')
  }
  for (const [x, y, arm] of [[8, 9, 2], [23, 11, 2], [12, 23, 1], [22, 22, 2], [16, 15, 1]]) twinkle(canvas, x, y, arm, '#7dd3fc')
}

/** Eight spikes of ice flying out from the bite, pale at the root and white at the tip. */
const shards = (canvas, reach) => {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8
    const tip = [Math.round(C + Math.cos(angle) * reach), Math.round(C + Math.sin(angle) * reach)]
    thinLine(canvas, [C, C], tip, '#67e8f9')
    canvas.set(tip[0], tip[1], '#ffffff')
  }
}
