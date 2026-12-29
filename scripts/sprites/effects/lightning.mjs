/**
 * Lightning Bolt: a jagged bolt crackling from left to right across the whole
 * frame, with a white-hot core and a pale blue glow. Each frame zigzags a
 * different way. The game stretches this frame across from the caster to the
 * target, so draw it edge to edge.
 */
import { noise, thinLine } from './parts/shapes.mjs'

export const id = 'lightning'
export const frames = 4
export const size = 32

const MIDDLE = 16
/** How many corners the zigzag has across the frame. */
const CORNERS = 7

export const draw = (canvas, frame) => {
  const points = zigzag(frame)
  // The glow first (a pixel above and below the line), then the core on top.
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    thinLine(canvas, [a[0], a[1] - 1], [b[0], b[1] - 1], '#7dd3fc')
    thinLine(canvas, [a[0], a[1] + 1], [b[0], b[1] + 1], '#7dd3fc')
  }
  for (let i = 1; i < points.length; i++) thinLine(canvas, points[i - 1], points[i], '#f0f9ff')
  branch(canvas, points, frame)
}

/** The corners of the bolt: evenly across, each a fixed "random" height above or below the middle. */
const zigzag = (frame) => {
  return Array.from({ length: CORNERS + 1 }, (_, i) => {
    const x = Math.round((i * (32 - 1)) / CORNERS)
    const edge = i === 0 || i === CORNERS
    const y = edge ? MIDDLE : Math.round(MIDDLE + (noise(frame * 10 + i) - 0.5) * 16)
    return [x, y]
  })
}

/** A short fork off one corner. */
const branch = (canvas, points, frame) => {
  const [x, y] = points[2 + (frame % 4)]
  const down = noise(frame + 99) > 0.5 ? 1 : -1
  thinLine(canvas, [x, y], [x + 4, y + down * 5], '#bae6fd')
}
