/**
 * A powder keg skeleton: a skeleton with a lit powder keg strapped to its back
 * (the colours of public/art/enemies/powder_keg.svg). When it attacks, it
 * blows itself up next to you.
 * Its attack: the fuse burns down over three frames, the keg glows hot, and
 * the last frame is the blast.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, POSES } from '../frame.mjs'
import { BONE, drawSkeleton, spark } from './parts/undead-bones.mjs'

export const id = 'powder_keg'

/**
 * Its own poses: the usual fields (see POSES in frame.mjs) plus
 * - fuse: how much of the fuse is left, from 1 (all of it) to 0,
 * - hot: true when the keg is about to go off (it glows),
 * - blast: true for the explosion frame, which draws only the blast.
 */
const IDLE = POSES.idle.map((pose, i) => ({ ...pose, fuse: 1, flicker: i }))

const ATTACK = [
  { ...POSES.walk[0], fuse: 0.7, flicker: 0 },
  { ...POSES.walk[0], bob: 1, front: [32, 22], back: [17, 22], raised: true, fuse: 0.4, flicker: 1 },
  { ...POSES.idle[2], front: [31, 18], back: [16, 19], raised: true, fuse: 0.1, hot: true, flicker: 0 },
  { ...POSES.idle[0], blast: true },
]

export const rows = { idle: IDLE, attack: ATTACK }

const KEG_WOOD = material('#9a6034')
const HOT_WOOD = material('#e0602c')
const BAND = material('#5a6070')
const FUSE = material('#e8e0c8')

/** The fuse's path, from the top of the keg up and back, as offsets from the keg's centre. */
const FUSE_PATH = [[-2, -7], [-3, -10], [-2, -13], [-4, -16]]

export const draw = (canvas, pose) => {
  if (pose.blast) return drawBlast(canvas)
  drawSkeleton(canvas, pose, { behind: (c) => drawKeg(c, [15, 27 + pose.bob], pose) })
}

/** The keg on its back: a round wooden barrel with two iron bands, and the fuse on top. */
const drawKeg = (canvas, [x, y], pose) => {
  canvas.ellipse(x, y, 6, 7.5, pose.hot ? HOT_WOOD : KEG_WOOD)
  for (const dy of [-4, 4]) canvas.rect(x - 5, y + dy, x + 5, y + dy, BAND, { edge: false })
  drawFuse(canvas, [x, y], pose.fuse, pose.flicker)
}

/** As much of the fuse as is left, and the spark burning at its end. */
const drawFuse = (canvas, [x, y], left, flicker) => {
  const points = FUSE_PATH.map(([dx, dy]) => [x + dx, y + dy])
  const end = pointPartway(points, left)
  const burnt = points.slice(0, Math.max(1, Math.ceil(left * (points.length - 1))))
  ;[...burnt, end].reduce((from, to) => {
    canvas.line(from, to, 1, FUSE, { edge: false })
    return to
  })
  spark(canvas, end.map(Math.round), flicker)
}

/** The point a fraction of the way along a path of points (0 is the start, 1 the end). */
const pointPartway = (points, fraction) => {
  const scaled = fraction * (points.length - 1)
  const i = Math.min(points.length - 2, Math.floor(scaled))
  const t = scaled - i
  const [a, b] = [points[i], points[i + 1]]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

/** The blast: a big jagged ball of fire, hottest in the middle, with smoke round it and bones flying out. */
const drawBlast = (canvas) => {
  const centre = [24, 26]
  burst(canvas, centre, 21, 16, material('#6b7280'))
  burst(canvas, centre, 17, 12, material('#ea580c'))
  burst(canvas, centre, 12, 8, material('#f59e0b'))
  burst(canvas, centre, 7, 4.5, material('#fde68a'))
  canvas.ellipse(...centre, 2.5, 2.5, material('#fff7ed'), { edge: false, flat: true })
  // Bits of bone and keg thrown out of the fire.
  for (const [x, y] of [[3, 7], [44, 10], [3, 42], [44, 40]]) canvas.rect(x, y, x + 1, y, BONE, { edge: false })
  canvas.rect(39, 2, 40, 4, KEG_WOOD, { edge: false })
}

/** A spiky star shape: `points` tips at radius `outer`, dips at `inner` between them, turned a little. */
const burst = (canvas, [cx, cy], outer, inner, mat, points = 11) => {
  const corners = []
  for (let i = 0; i < points * 2; i++) {
    const angle = (Math.PI * i) / points + 0.3
    const radius = i % 2 === 0 ? outer : inner
    corners.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius])
  }
  canvas.polygon(corners, mat, { flat: true })
}
