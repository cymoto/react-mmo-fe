/**
 * A rock troll's boulder, tumbling through the air: a lumpy grey rock with a
 * lighter top and a couple of cracks, turned a quarter round each frame.
 */
import { material, thinLine, turn } from './parts/shapes.mjs'

export const id = 'rock'
export const frames = 4
export const size = 16

const STONE = material('#8b8f98')
const CENTRE = [8, 8]
/** The lumpy outline of the rock, before it's turned. */
const LUMPS = [[3, 6], [6, 3], [10, 3], [13, 6], [13, 10], [10, 13], [5, 13], [3, 10]]

export const draw = (canvas, frame) => {
  const angle = (frame * Math.PI) / 2
  const at = ([x, y]) => turn([x, y], CENTRE, angle)
  canvas.polygon(LUMPS.map(at), STONE)
  thinLine(canvas, at([6, 6]).map(Math.round), at([8, 9]).map(Math.round), '#5b5f68')
  thinLine(canvas, at([10, 8]).map(Math.round), at([11, 11]).map(Math.round), '#5b5f68')
  canvas.outline()
}
