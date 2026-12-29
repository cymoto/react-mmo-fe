/**
 * An ice drake: pale blue scales, frosty white wings and an icy belly, with
 * frost glinting on its wings. Its bite bursts into a spray of ice shards.
 * The body and poses are shared with the other drakes (see parts/drake.mjs).
 */
import { DRAKE_ATTACK, DRAKE_IDLE, drakeDrawer } from './parts/drake.mjs'

export const id = 'ice_drake'

export const rows = { idle: DRAKE_IDLE, attack: DRAKE_ATTACK }

/** A frost sparkle (a little white plus sign) on its back, and a cold breath at its jaws. */
const aura = (canvas, at, pose, [mx, my]) => {
  const [sx, sy] = at([22, 26])
  canvas.dots([[sx, sy], [sx - 1, sy], [sx + 1, sy], [sx, sy - 1], [sx, sy + 1]], '#ffffff')
  canvas.dots([[mx + 1, my + 1], [mx + 2, my]], pose.wing > 0.5 ? '#e0f2fe' : '#bae6fd')
}

/** Ice shards flying out of the open jaws: white points with cyan around them. */
const burst = (canvas, [mx, my]) => {
  for (const [dx, dy] of [[1, 0], [3, -2], [4, 2], [5, -1], [5, 3], [3, -3]]) {
    canvas.dots([[mx + dx, my + 1 + dy]], '#ffffff')
    canvas.dots([[mx + dx - 1, my + 1 + dy], [mx + dx, my + dy]], '#67e8f9')
  }
}

export const draw = drakeDrawer({ scales: '#7fb3e0', wing: '#bfdbfe', belly: '#e0f2fe', horn: '#f8fafc', eye: '#22d3ee' }, { aura, burst })
