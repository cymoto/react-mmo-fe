/**
 * An automaton with a steel sword: one of Dr Warmachine's brass-and-steel
 * robots, floating over a rolling iron ball (see parts/automaton-body.mjs),
 * with a brass fin on its head. Its attack is the same overhead chop as the
 * hero's swing, and the ball rolls forward as it lunges.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { POSES } from '../frame.mjs'
import { draw as drawSword } from '../weapons/short-sword.mjs'
import { BRASS, drawAutomaton, withRoll } from './parts/automaton-body.mjs'

export const id = 'automaton'

export const rows = { idle: withRoll(POSES.idle), attack: withRoll(POSES.swing) }

export const draw = (canvas, pose) => {
  drawAutomaton(canvas, pose, {
    onHead: (c, j) => drawCrest(c, j.head),
    inFront: (c) => drawSword(c, pose),
  })
}

/** A brass fin along the top of the dome. */
const drawCrest = (canvas, [hx, hy]) => {
  canvas.polygon([[hx - 4, hy - 6], [hx - 2, hy - 10], [hx + 3, hy - 10], [hx + 2, hy - 6]], BRASS)
}
