/**
 * A golem guardian: a rock golem with a squared stone helm, a big slab of
 * stone for a shield in its front fist and a stone maul over its back
 * shoulder (the colours of public/art/enemies/golem_guardian.svg and
 * public/art/enemy-weapons/stone-maul-and-shield.svg). The body comes from
 * parts/rock-golem.mjs.
 *
 * Idle: slow, heavy breathing behind its raised shield, its rune and eyes
 * flaring as it breathes in.
 * Attack: a shield bash. It pulls the shield in and crouches, lunges forward
 * with the shield out, slams it into the target with its rune blazing and
 * chips of stone flying, then settles back.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material } from '../frame.mjs'
import { DARK_ROCK, drawDust, drawGolem, MOSS, ROCK } from './parts/rock-golem.mjs'

export const id = 'golem_guardian'

/** Its poses (see parts/rock-golem.mjs), plus impact: true on the frame the shield hits. */
const IDLE = [
  { bob: 0, front: [37, 27], back: [17, 18], glow: 'bright' },
  { bob: 0, front: [37, 27], back: [17, 18], glow: 'bright' },
  { bob: 1, front: [37, 28], back: [17, 19] },
  { bob: 1, front: [37, 28], back: [17, 19] },
]

const BASH = [
  { bob: 2, lean: -2, front: [33, 28], back: [15, 20] },
  { bob: 1, lean: 2, front: [40, 26], back: [18, 19], glow: 'bright' },
  { bob: 0, lean: 4, front: [42, 25], back: [19, 18], impact: true, glow: 'bright' },
  { bob: 1, lean: 1, front: [38, 27], back: [17, 19] },
]

export const rows = { idle: IDLE, attack: BASH }

const WOOD = material('#6a4024')
const GLOW = '#fbbf24'
const BRIGHT_GLOW = '#fef08a'

export const draw = (canvas, pose) => {
  drawGolem(canvas, pose, {
    behind: (c) => drawMaul(c, pose.back),
    onHead: (c, j) => drawHelm(c, j.head),
    inFront: (c) => drawSlabShield(c, pose),
  })
  if (pose.impact) drawDust(canvas, [pose.front[0] + 4, pose.front[1] - 2])
}

/** The maul resting over its far shoulder: a dark wooden haft and a blocky stone head up behind it. */
const drawMaul = (canvas, [x, y]) => {
  canvas.line([x + 3, y + 6], [x - 6, y - 10], 2.5, WOOD)
  canvas.polygon([[x - 13, y - 14], [x - 3, y - 18], [x, y - 11], [x - 10, y - 7]], ROCK)
  canvas.polygon([[x - 6, y - 16], [x - 3, y - 18], [x, y - 11], [x - 4, y - 9]], DARK_ROCK, { edge: false })
}

/** A squared stone helm on its head, with a tuft of moss. */
const drawHelm = (canvas, [hx, hy]) => {
  canvas.rect(hx - 6, hy - 8, hx + 6, hy - 3, DARK_ROCK)
  canvas.rect(hx - 6, hy - 3, hx - 4, hy + 3, DARK_ROCK)
  canvas.dots([[hx - 4, hy - 9], [hx - 3, hy - 9], [hx + 2, hy - 9]], MOSS.base)
}

/** The stone slab shield held up in front of the front fist: moss on top and a glowing rune carved in it. */
const drawSlabShield = (canvas, pose) => {
  const [x, y] = pose.front
  canvas.polygon([[x - 3, y - 11], [x + 3, y - 13], [x + 5, y - 8], [x + 5, y + 9], [x + 1, y + 13], [x - 3, y + 9]], ROCK)
  canvas.polygon([[x + 1, y], [x + 5, y], [x + 5, y + 9], [x + 1, y + 13]], DARK_ROCK, { edge: false })
  canvas.polygon([[x - 3, y - 11], [x + 3, y - 13], [x + 4, y - 10], [x - 2, y - 8]], MOSS, { edge: false })
  const glow = pose.glow === 'bright' ? BRIGHT_GLOW : GLOW
  for (let dy = -5; dy <= 5; dy++) canvas.dots([[x + 1, y + dy]], glow)
  canvas.dots([[x - 1, y - 2], [x, y - 1], [x + 2, y - 1], [x + 3, y - 2], [x - 1, y + 2], [x + 3, y + 2]], glow)
}
