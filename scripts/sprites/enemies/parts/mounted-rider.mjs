/**
 * Small pieces for riders on mounts. A rider sits on a horse in the same
 * 48 x 48 frame as everyone else, so it's drawn smaller than an enemy on foot.
 *
 * Like the other helpers in this sub-folder, this file isn't an enemy itself.
 */
import { material, tint } from '../../frame.mjs'

const SOCKET = material('#1b1f2a')
const EYE_GLOW = '#f87171'

/** A small skull facing right: a round head, two dark eye holes with a red glow, and teeth. */
export const drawSmallSkull = (canvas, [hx, hy], bone) => {
  canvas.ellipse(hx, hy, 5, 4.6, bone)
  canvas.rect(hx + 1, hy - 1, hx + 2, hy, SOCKET, { edge: false })
  canvas.rect(hx - 2, hy - 1, hx - 1, hy, SOCKET, { edge: false })
  canvas.dots([[hx + 2, hy - 1], [hx - 1, hy - 1]], EYE_GLOW)
  canvas.rect(hx - 1, hy + 3, hx + 3, hy + 3, material(tint(bone.base, -0.3)), { edge: false })
}
