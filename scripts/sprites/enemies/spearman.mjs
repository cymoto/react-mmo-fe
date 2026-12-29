/**
 * A shield spearman: a skeleton in an iron helmet behind a big round wooden
 * shield, with a long spear (the colours of public/art/enemies/spearman.svg
 * and public/art/enemy-weapons/spear.svg). Its spear reaches 2 tiles.
 * Its attack: pull the spear back behind the shield, then lunge and thrust it
 * out to the edge of the frame. The shield stays up the whole time.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, unit } from '../frame.mjs'
import { boneHand, drawSkeleton } from './parts/undead-bones.mjs'

export const id = 'spearman'

/**
 * Its own poses. Besides the usual fields (see POSES in frame.mjs):
 * - front is the shield hand and back the spear hand,
 * - spearAim: which way the spear points from the back hand,
 * - spearBehind: true when the spear stands upright behind it (idle),
 * - hit: true in the frame the thrust lands (a glint at the tip).
 */
const STANCE = [[29, 45], [18, 45]]
const IDLE = [0, 0, 1, 1].map((bob) => ({ bob, front: [31, 30 + bob], back: [17, 28 + bob], feet: STANCE, spearAim: [-0.3, -1], spearBehind: true }))

const ATTACK = [
  // Spear brought level, behind the shield.
  { bob: 0, front: [31, 30], back: [18, 26], feet: STANCE, spearAim: [1, 0] },
  // Drawn back hard, ready to strike.
  { bob: 0, front: [30, 30], back: [14, 26], feet: [[28, 45], [17, 45]], spearAim: [1, 0] },
  // The thrust: a step forward and the spear out at full reach.
  { bob: 1, front: [33, 30], back: [27, 25], feet: [[33, 45], [19, 45]], spearAim: [1, 0], hit: true },
  // Holding it out, then easing back.
  { bob: 1, front: [32, 30], back: [24, 25], feet: [[32, 45], [19, 45]], spearAim: [1, 0] },
]

export const rows = { idle: IDLE, attack: ATTACK }

// The spear runs from 8 pixels behind the hand to 20 in front of it.
const BUTT_BEHIND_HAND = 8
const TIP_PAST_HAND = 20
const HEAD_LENGTH = 6

const SHAFT = material('#9a6034')
const STEEL = material('#c4cad8')
const RED_WRAP = material('#b91c1c')
const IRON = material('#8a92a4')
const DARK_IRON = material('#5a6070')
const SHIELD_WOOD = material('#8a5a34')
const GOLD = material('#e2b848')

export const draw = (canvas, pose) => {
  drawSkeleton(canvas, pose, {
    behind: (c) => pose.spearBehind && drawSpear(c, pose),
    onHead: (c, j) => drawHelmet(c, j.head),
    inFront: (c) => {
      if (!pose.spearBehind) drawSpear(c, pose)
      boneHand(c, pose.back)
      drawShield(c, pose.front)
    },
  })
}

/** A wooden shaft with an iron band, a red wrap and a leaf-shaped steel head. */
const drawSpear = (canvas, pose) => {
  const [dx, dy] = unit(pose.spearAim)
  const [hx, hy] = pose.back
  const at = (d) => [hx + dx * d, hy + dy * d]
  canvas.line(at(-BUTT_BEHIND_HAND), at(TIP_PAST_HAND - HEAD_LENGTH), 2, SHAFT)
  canvas.ellipse(...at(-BUTT_BEHIND_HAND + 2), 1.2, 1.2, DARK_IRON, { edge: false })
  canvas.ellipse(...at(TIP_PAST_HAND - HEAD_LENGTH - 1), 1.3, 1.3, RED_WRAP, { edge: false })
  // The head: wide in the middle, a point at the tip. (-dy, dx) is "sideways" from the spear.
  const side = (d, w) => [at(d)[0] - dy * w, at(d)[1] + dx * w]
  canvas.polygon([at(TIP_PAST_HAND - HEAD_LENGTH), side(TIP_PAST_HAND - 3, 2.2), at(TIP_PAST_HAND + 1), side(TIP_PAST_HAND - 3, -2.2)], STEEL)
  if (pose.hit) drawGlint(canvas, at(TIP_PAST_HAND))
}

/** A little white star where the spear point lands. */
const drawGlint = (canvas, [x, y]) => {
  const cx = Math.min(Math.round(x), 46)
  const cy = Math.round(y)
  canvas.dots([[cx, cy - 2], [cx, cy - 3], [cx, cy + 2], [cx, cy + 3], [cx - 2, cy - 2], [cx - 2, cy + 2]], '#ffffff')
}

/** An iron helmet: a dome over the top of the skull with a darker rim and a shine. */
const drawHelmet = (canvas, [hx, hy]) => {
  canvas.polygon([[hx - 9, hy - 2], [hx - 7, hy - 7], [hx - 2, hy - 10], [hx + 3, hy - 10], [hx + 8, hy - 7], [hx + 9, hy - 2]], IRON)
  canvas.rect(hx - 9, hy - 3, hx + 9, hy - 2, DARK_IRON)
  canvas.dots([[hx - 3, hy - 8], [hx - 2, hy - 8]], '#ffffff')
}

/** A big round wooden shield seen a little from the side, with a gold band and an iron boss. */
const drawShield = (canvas, [x, y]) => {
  canvas.ellipse(x, y, 6, 8.5, SHIELD_WOOD)
  canvas.rect(x - 5, y - 1, x + 5, y, GOLD, { edge: false })
  canvas.ellipse(x + 1, y, 2, 2, IRON)
}
