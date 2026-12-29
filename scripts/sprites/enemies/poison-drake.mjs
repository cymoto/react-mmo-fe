/**
 * A poison drake: sickly green scales and wings and a pale lime belly, with
 * venom dripping from its jaws. Its bite sprays green venom.
 * The body and poses are shared with the other drakes (see parts/drake.mjs).
 */
import { DRAKE_ATTACK, DRAKE_IDLE, drakeDrawer } from './parts/drake.mjs'

export const id = 'poison_drake'

export const rows = { idle: DRAKE_IDLE, attack: DRAKE_ATTACK }

/** A drop of venom hanging from its jaw, stretching a little lower on each wing beat. */
const aura = (canvas, at, pose, [mx, my]) => {
  const drip = 1 + Math.round(pose.wing * 2)
  for (let dy = 1; dy <= drip; dy++) canvas.set(mx - 2, my + 3 + dy, '#a3e635')
  canvas.set(mx - 2, my + 4 + drip, '#d9f99d')
}

/** A spray of green venom out of the open jaws. */
const burst = (canvas, [mx, my]) => {
  for (const [dx, dy] of [[1, 0], [2, 2], [3, -1], [4, 1], [4, 3], [5, -2], [5, 1], [3, -1]]) canvas.set(mx + dx, my + 1 + dy, '#84cc16')
  canvas.dots([[mx + 2, my + 1], [mx + 5, my + 2]], '#d9f99d')
}

export const draw = drakeDrawer({ scales: '#4d7c0f', wing: '#65a30d', belly: '#bef264', horn: '#d9f99d', eye: '#facc15' }, { aura, burst })
