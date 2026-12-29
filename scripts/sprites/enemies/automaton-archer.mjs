/**
 * An automaton archer: the brass-and-steel robot (parts/automaton-body.mjs)
 * with a quiver of arrows on its back and a hunting bow, drawn and shot the
 * same way as the skeleton archer's (skeleton-archer.mjs). Its ball stays
 * still while it shoots and rolls while it idles.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, POSES } from '../frame.mjs'
import { BRASS, clampHand, drawAutomaton, withRoll } from './parts/automaton-body.mjs'
import { drawBowCarried, drawBowDrawn } from './skeleton-archer.mjs'

export const id = 'automaton_archer'

export const rows = { idle: withRoll(POSES.idle), attack: withRoll(POSES['shoot-bow'], false) }

const QUIVER = material('#8a5a34')
const FLETCH = '#e8e0c8'

export const draw = (canvas, pose, row) => {
  drawAutomaton(canvas, pose, {
    behind: (c, j) => drawQuiver(c, j.backShoulder),
    inFront: (c) => {
      if (row === 'attack') drawBowDrawn(c, pose)
      else drawBowCarried(c, pose)
      clampHand(c, pose.front)
    },
  })
}

/** A leather quiver slung across its back, the feathers of three arrows poking out over the shoulder. */
const drawQuiver = (canvas, [sx, sy]) => {
  canvas.line([sx - 4, sy - 9], [sx + 1, sy + 6], 4, QUIVER)
  canvas.line([sx - 5, sy - 8], [sx - 2, sy - 9], 1.5, BRASS, { edge: false })
  for (const [x, y] of [[sx - 6, sy - 12], [sx - 4, sy - 13], [sx - 2, sy - 12]]) canvas.dots([[x, y], [x, y + 1], [x, y + 2]], FLETCH)
}
