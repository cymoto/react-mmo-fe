/**
 * An automaton rifleman: the brass-and-steel robot (parts/automaton-body.mjs)
 * with a thin antenna topped by a red bulb (it sights by it) and the same
 * musket and bayonet as the skeleton rifleman (skeleton-rifleman.mjs). It
 * uses that rifleman's poses: raise, aim, fire with a flash, then smoke.
 * The ball stays still while it shoots, since a rifleman can't move and shoot.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { clampHand, drawAutomaton, STEEL, withRoll } from './parts/automaton-body.mjs'
import { drawMusket, drawMuzzleFlash, drawSmoke, MUZZLE_AT, pointAlong, rows as riflemanRows } from './skeleton-rifleman.mjs'

export const id = 'automaton_rifleman'

export const rows = { idle: withRoll(riflemanRows.idle), attack: withRoll(riflemanRows.attack, false) }

export const draw = (canvas, pose) => {
  drawAutomaton(canvas, pose, {
    onHead: (c, j) => drawAntenna(c, j.head),
    inFront: (c) => {
      drawMusket(c, pose.gun)
      clampHand(c, pose.front)
      clampHand(c, pose.back)
      const muzzle = pointAlong(pose.gun, MUZZLE_AT + 2)
      if (pose.shot === 'flash') drawMuzzleFlash(c, muzzle)
      if (pose.shot === 'smoke') drawSmoke(c, muzzle)
    },
  })
}

/** A thin steel antenna leaning back from the dome, with a glowing red bulb on its tip. */
const drawAntenna = (canvas, [hx, hy]) => {
  canvas.line([hx - 2, hy - 6], [hx - 5, hy - 12], 1, STEEL, { edge: false })
  canvas.dots([[hx - 5, hy - 13], [hx - 6, hy - 13], [hx - 5, hy - 12]], '#f87171')
}
