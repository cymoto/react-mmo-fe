/**
 * Automatons, Dr Warmachine's robots: brass-and-steel bodies floating over a
 * rolling iron ball, and what each kind adds (a crest, a quiver, an antenna,
 * a smokestack and strap).
 */
import { material } from '../pixel-canvas.mjs'
import { GOLD, DARK, SHINE } from './shared.mjs'

const BRASS = material('#c9963a')
const STEEL = material('#9aa3b5')
const ROBOT_IRON = material('#4a505e')
const ROBOT_GLOW = '#67e8f9'
const FAINT_GLOW = '#2b8a8f'

/**
 * The iron ball an automaton floats on instead of legs: a dark ball with a
 * brass band round its middle, two rivets on the band, and a shine on top.
 */
const automatonBall = (canvas) => {
  canvas.ellipse(18, 30, 5.5, 5.5, ROBOT_IRON)
  canvas.rect(13, 30, 23, 30, BRASS, { edge: false })
  canvas.dots([[15, 30], [20, 30]], BRASS.edge)
  canvas.dots([[16, 26], [15, 27]], STEEL.light)
}

/** The faint glow in the gap between the floating body and its ball (whatever keeps it up). */
const automatonGlow = (canvas) => {
  canvas.dots([[15, 23], [16, 23], [17, 24], [18, 24], [19, 24], [20, 23], [21, 23]], FAINT_GLOW)
  canvas.dots([[17, 23], [18, 23], [19, 23]], ROBOT_GLOW)
}

/** A barrel-shaped brass body with rivets down its sides and a little steel gear on the chest. */
const automatonBody = (canvas) => {
  canvas.ellipse(18, 19, 7, 3.5, BRASS)
  canvas.rect(11, 13, 25, 19, BRASS)
  canvas.rect(12, 12, 24, 13, STEEL)
  for (const y of [14, 17]) canvas.dots([[12, y], [24, y]], BRASS.edge)
  canvas.ellipse(18, 16.5, 2.5, 2.5, STEEL)
  canvas.dots([[18, 13], [18, 20], [15, 16], [21, 16]], STEEL.shade)
  canvas.dots([[18, 16]], ROBOT_IRON.base)
}

/** Steel arms in two jointed pieces, hanging at its sides with brass clamp hands. */
const automatonArms = (canvas) => {
  for (const side of [-1, 1]) {
    const shoulder = [18 + side * 7.5, 14]
    const elbow = [18 + side * 9, 18]
    const hand = [18 + side * 9, 22]
    canvas.line(shoulder, elbow, 2, STEEL)
    canvas.line(elbow, hand, 2, STEEL)
    canvas.ellipse(...shoulder, 2, 2, BRASS)
    canvas.ellipse(...hand, 1.5, 1.5, BRASS)
  }
}

/** A domed steel head on a brass collar, with a glowing slit for an eye. */
const automatonHead = (canvas) => {
  canvas.rect(15, 10, 21, 11, BRASS)
  canvas.ellipse(18, 6.5, 5.5, 5, STEEL)
  canvas.rect(13, 6, 23, 8, STEEL)
  canvas.rect(14, 6, 22, 7, DARK, { edge: false })
  canvas.dots([[16, 6], [17, 6], [18, 6], [19, 6], [20, 6]], ROBOT_GLOW)
  canvas.dots([[15, 3], [16, 2]], SHINE)
  canvas.dots([[14, 9], [22, 9]], STEEL.edge)
}

/** A whole automaton, then what makes each kind different (drawn behind it or on top). */
const automaton = (extras = () => {}, behind = () => {}) => {
  return (canvas) => {
    behind(canvas)
    automatonBall(canvas)
    automatonGlow(canvas)
    automatonBody(canvas)
    automatonArms(canvas)
    automatonHead(canvas)
    extras(canvas)
  }
}

/** A steel fin along the top of the head, for the sword automaton. */
const automatonCrest = (canvas) => {
  canvas.polygon([[15, 2], [17, -1], [22, -1], [21, 2]], BRASS)
  canvas.dots([[18, 0]], BRASS.light)
}

/** A brass quiver of arrows on its back, for the archer. */
const automatonQuiver = (canvas) => {
  canvas.line([29, 5], [25, 16], 3.5, material('#8a5a34'))
  canvas.rect(27, 5, 30, 5, BRASS, { edge: false })
  for (const [x, y] of [[28, 2], [30, 3]]) canvas.dots([[x, y], [x, y + 1], [x, y + 2]], '#e8e0c8')
}

/** A thin antenna with a glowing bulb (it sights its musket by it), for the rifleman. */
const automatonAntenna = (canvas) => {
  canvas.line([21, 3], [24, -1], 1, STEEL, { edge: false })
  canvas.dots([[24, 0], [25, 0]], '#f87171')
}

/** A little smokestack on its back puffing grey smoke, for the mortarman. */
const automatonSmokestack = (canvas) => {
  canvas.rect(24, 3, 26, 11, ROBOT_IRON)
  canvas.rect(23, 3, 27, 3, BRASS, { edge: false })
  canvas.ellipse(28, 1, 2, 1.5, material('#9ca3af'), { edge: false })
}

/** A leather strap across its body with a gold buckle, for the mortarman. */
const automatonStrap = (canvas) => {
  canvas.line([12, 13], [22, 21], 1.6, material('#7a4a2c'), { edge: false })
  canvas.dots([[17, 17]], GOLD.base)
}

/** Every automaton's picture, by enemy kind. */
export const AUTOMATON_PICTURES = {
  automaton: automaton(automatonCrest),
  automaton_archer: automaton(() => {}, automatonQuiver),
  automaton_rifleman: automaton(automatonAntenna),
  automaton_mortarman: automaton(automatonStrap, automatonSmokestack),
}
