/**
 * A skeleton archer in a green hood, with a hunting bow (the same colours as
 * public/art/enemies/skeleton_archer.svg and public/art/gear/hunting-bow.svg).
 * Its attack is the hero's shoot-bow row: nock, draw, full draw, then let go,
 * with the arrow flying off to the right in the last frame.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, POSES, stringLine, tint } from '../frame.mjs'
import { drawSkeleton } from './parts/undead-bones.mjs'

export const id = 'skeleton_archer'

export const rows = { idle: POSES.idle, attack: POSES['shoot-bow'] }

const HOOD = material('#3f7a3a')
const BOW_WOOD = material('#9a6034')
const ARROW = material('#c8a46a')
const FLETCH = '#e8e0c8'

export const draw = (canvas, pose, row) => {
  drawSkeleton(canvas, pose, {
    onBody: (c, j) => drawMantle(c, j),
    onHead: (c, j) => drawHood(c, j),
    inFront: (c) => (row === 'attack' ? drawBowDrawn(c, pose) : drawBowCarried(c, pose)),
  })
}

/** A short green cape over the shoulders, the bottom of the hood. */
const drawMantle = (canvas, j) => {
  const y = j.frontShoulder[1]
  canvas.polygon([[18, y - 2], [29, y - 2], [30, y + 3], [24, y + 5], [17, y + 3]], HOOD)
}

/** A hood over the top and back of the skull, open on the face side. */
const drawHood = (canvas, j) => {
  const [hx, hy] = j.head
  canvas.polygon(
    [[hx - 9, hy + 8], [hx - 9, hy - 3], [hx - 5, hy - 8], [hx + 2, hy - 9], [hx + 8, hy - 6], [hx + 9, hy - 2], [hx + 5, hy - 4], [hx - 2, hy - 4], [hx - 4, hy + 2], [hx - 3, hy + 8]],
    HOOD,
  )
  canvas.dots([[hx - 4, hy - 7], [hx - 3, hy - 7]], tint(HOOD.base, 0.4))
}

/** Out of a fight the bow hangs from the front hand, unstrung side down. */
export const drawBowCarried = (canvas, pose) => {
  const [hx, hy] = pose.front
  canvas.line([hx - 1, hy - 7], [hx + 2, hy + 8], 2.5, BOW_WOOD)
  stringLine(canvas, [hx - 2, hy - 7], [hx, hy + 8])
}

/**
 * In the attack the bow stands upright in the front hand and the string runs
 * from each tip to the back hand, which pulls it. The arrow sits on the
 * string until the last frame, when the back hand flicks back (x 21 or less)
 * and the arrow is shown flying away.
 */
export const drawBowDrawn = (canvas, pose) => {
  const [hx, hy] = pose.front
  const top = [hx + 1, hy - 11]
  const bottom = [hx + 1, hy + 11]
  canvas.line(top, [hx + 3, hy], 2.5, BOW_WOOD)
  canvas.line([hx + 3, hy], bottom, 2.5, BOW_WOOD)
  const letGo = pose.back[0] <= 21
  const nock = letGo ? [hx - 1, hy] : pose.back
  for (const tip of [top, bottom]) stringLine(canvas, tip, nock)
  if (letGo) drawFlyingArrow(canvas, hy)
  else drawArrow(canvas, pose.back, [hx + 7, hy])
}

/** An arrow from its feathers (tail) to its point (head). */
const drawArrow = (canvas, tail, head) => {
  canvas.line(tail, head, 1.5, ARROW, { edge: false })
  canvas.dots([[head[0] + 1, head[1]]], '#d9dde6')
  canvas.dots([[tail[0], tail[1] - 1], [tail[0], tail[1] + 1]], FLETCH)
}

/** The arrow just after it's let go: out past the bow, with a speed streak behind it. */
const drawFlyingArrow = (canvas, y) => {
  drawArrow(canvas, [42, y], [46, y])
  canvas.dots([[39, y - 1], [40, y - 1], [39, y + 1], [40, y + 1]], '#e8e2d0')
}
