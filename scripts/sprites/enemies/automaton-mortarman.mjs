/**
 * An automaton mortarman: the brass-and-steel robot (parts/automaton-body.mjs)
 * with a little smokestack on its back and a leather strap across its body,
 * holding the same hand mortar as the skeleton mortarman (parts/hand-mortar.mjs)
 * in the same poses (skeleton-mortarman.mjs): tilt, brace, fire with a flash,
 * then smoke. The ball stays still while it shoots.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material } from '../frame.mjs'
import { BRASS, clampHand, drawAutomaton, withRoll } from './parts/automaton-body.mjs'
import { drawHandMortar, drawMortarSmoke, drawMuzzleFlash } from './parts/hand-mortar.mjs'
import { rows as mortarmanRows } from './skeleton-mortarman.mjs'

export const id = 'automaton_mortarman'

export const rows = { idle: withRoll(mortarmanRows.idle), attack: withRoll(mortarmanRows.attack, false) }

const IRON = material('#4a505e')
const STRAP = material('#7a4a2c')
const SMOKE = material('#9ca3af')

export const draw = (canvas, pose) => {
  drawAutomaton(canvas, pose, {
    behind: (c, j) => drawSmokestack(c, j.backShoulder, pose.roll),
    onBody: (c, j) => drawStrap(c, j),
    inFront: (c) => {
      drawHandMortar(c, pose.mortar)
      clampHand(c, pose.front)
      clampHand(c, pose.back)
      if (pose.shot === 'flash') drawMuzzleFlash(c, pose.mortar)
      if (pose.shot === 'smoke') drawMortarSmoke(c, pose.mortar)
    },
  })
}

/** A short iron smokestack behind its back shoulder, with a brass rim and a puff of smoke that drifts up frame by frame. */
const drawSmokestack = (canvas, [sx, sy], roll) => {
  canvas.rect(sx - 8, sy - 10, sx - 5, sy + 2, IRON)
  canvas.rect(sx - 9, sy - 10, sx - 4, sy - 10, BRASS, { edge: false })
  const rise = roll % 2
  canvas.ellipse(sx - 7, sy - 13 - rise, 2, 1.6, SMOKE, { edge: false })
}

/** A leather strap from the back shoulder down across the body to the front hip, with a gold buckle. */
const drawStrap = (canvas, j) => {
  const from = [j.backShoulder[0] - 1, j.backShoulder[1] - 3]
  const to = [j.frontHip[0] + 3, j.frontHip[1] - 4]
  canvas.line(from, to, 2, STRAP, { edge: false })
  canvas.dots([[Math.round((from[0] + to[0]) / 2), Math.round((from[1] + to[1]) / 2)]], BRASS.light)
}
