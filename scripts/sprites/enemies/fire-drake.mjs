/**
 * A fire drake: red scales, orange wings and a golden belly, with embers
 * drifting off its jaws. Its bite breathes a short gout of fire.
 * The body and poses are shared with the other drakes (see parts/drake.mjs).
 */
import { DRAKE_ATTACK, DRAKE_IDLE, drakeDrawer } from './parts/drake.mjs'

export const id = 'fire_drake'

export const rows = { idle: DRAKE_IDLE, attack: DRAKE_ATTACK }

/** A couple of embers floating up from its jaws, in a different place each wing beat. */
const aura = (canvas, at, pose, [mx, my]) => {
  const rise = Math.round(pose.wing * 2)
  canvas.dots([[mx + 1, my - 3 - rise], [mx - 2, my - 5 + rise]], '#fb923c')
  canvas.dots([[mx, my - 6]], '#fde047')
}

/** A cone of fire out of the open jaws: yellow at the mouth, orange and red at the edges. */
const burst = (canvas, [mx, my]) => {
  for (let step = 0; step <= 5; step++) {
    const half = Math.floor((step + 1) / 2)
    for (let dy = -half; dy <= half; dy++) {
      const color = Math.abs(dy) === half ? '#dc2626' : step < 2 ? '#fef08a' : '#f97316'
      canvas.set(mx + step, my + 1 + dy, color)
    }
  }
}

export const draw = drakeDrawer({ scales: '#b91c1c', wing: '#ea580c', belly: '#f59e0b', horn: '#fcd34d', eye: '#fde047' }, { aura, burst })
