/**
 * The armory's hand weapons: the wooden club, dagger, short sword, lance and
 * shield, holy mace, great axe and great hammer.
 */
import { material, tint } from '../pixel-canvas.mjs'
import { STEEL, DARK_STEEL, IRON, GOLD, WOOD, DARK_WOOD, LEATHER, BLUE_WRAP, RED_WRAP, TEAL, SHIELD_BLUE, SHINE, frame, pen, sparkle, gem, grip, blade } from './tools.mjs'
import { setGems, tierBladeEdges, tierTip } from './tier-parts.mjs'

// Each drawing gets the canvas and its tier's `look` (see tier-parts.mjs): the
// colour of its tips and edges, and the gem to set into its metal on gem tiers.

/** A knobbly wooden club: a wrapped handle widening to a heavy, knotted head. */
const woodenClub = (canvas) => {
  const f = frame([16, 76], [56, 12])
  canvas.polygon(f.points([[4, 3], [26, 4], [44, 9], [58, 10], [64, 7], [66, 0], [64, -7], [58, -10], [44, -9], [26, -4], [4, -3]]), WOOD)
  canvas.ellipse(...f.at(3), 4.5, 4.5, DARK_WOOD)
  grip(canvas, f, 5, 22, 7, LEATHER)
  // Two knots in the head, and a shine along its lit side.
  for (const [t, side, r] of [[42, -3, 2.5], [56, 3, 2]]) canvas.ellipse(...f.at(t, side), r, r, DARK_WOOD)
  pen(canvas, f.at(30, 3), f.at(60, 8), WOOD.light)
  // Iron studs.
  for (const [t, side] of [[48, 7], [56, -7], [62, 3]]) canvas.ellipse(...f.at(t, side), 1.6, 1.6, IRON, { edge: false })
}

/**
 * A dagger: a gem pommel, a wrapped grip, a curved gold guard and a short shining blade.
 * Tier: the blade's edges and point; gems in the guard's two arms.
 */
const dagger = (canvas, look) => {
  const f = frame([20, 70], [54, 16])
  gem(canvas, ...f.at(2), 4, '#c084fc')
  grip(canvas, f, 5, 18, 5, RED_WRAP)
  canvas.polygon(f.points([[18, 10], [21, 11], [22, 6], [21, 0], [22, -6], [21, -11], [18, -10], [19, 0]]), GOLD)
  gem(canvas, ...f.at(20, 0), 2, '#5eead4')
  setGems(canvas, look, [f.at(20, 7), f.at(20, -7)])
  blade(canvas, f, 22, f.length + 4, 9)
  tierBladeEdges(canvas, f, 22, f.length + 4, 9, look)
  sparkle(canvas, ...f.at(f.length - 2, 2).map(Math.round), 3)
}

/**
 * A short sword: gold pommel and guard with a gem, a blue-wrapped grip and a long steel blade.
 * Tier: the blade's edges and point; gems in the pommel and the guard's arms.
 */
const shortSword = (canvas, look) => {
  const f = frame([14, 78], [60, 8])
  canvas.ellipse(...f.at(2), 4, 4, GOLD)
  setGems(canvas, look, [f.at(2)])
  grip(canvas, f, 4, 18, 5, BLUE_WRAP)
  canvas.polygon(f.points([[17, 14], [21, 14], [22, 4], [21, -14], [17, -14], [18, 0]]), GOLD)
  gem(canvas, ...f.at(19.5, 0), 2.5, '#60a5fa')
  setGems(canvas, look, [f.at(19.5, 9), f.at(19.5, -9)])
  blade(canvas, f, 22, f.length + 2, 10)
  tierBladeEdges(canvas, f, 22, f.length + 2, 10, look)
  sparkle(canvas, ...f.at(f.length - 6, 4).map(Math.round), 4)
}

/**
 * A lance and shield: a tall, thick wooden lance standing just to the right
 * of a big heater shield (flat top, curving down to a point), running the
 * whole height of the picture. The lance has a gold butt cap, a long
 * blue-wrapped grip, a big steel cone (the vamplate) guarding the hand, a
 * wooden shaft that thins a little toward the top, a teal pennant, and a long
 * steel point with a ridge down its middle and a shine along its edge. The
 * shield has a gold rim and a teal cross with a gem.
 * Tier: the lance's point and the shield's rim; gems in the vamplate's rim and round the shield's rim.
 */
const lanceAndShield = (canvas, look) => {
  const f = frame([47, 83], [67, 4])
  const tip = f.length + 1
  drawLance(canvas, f, tip, look)
  drawPennant(canvas, f, tip)
  drawLancePoint(canvas, f, tip, look)
  drawKiteShield(canvas, look)
  sparkle(canvas, ...f.at(tip - 8, 9).map(Math.round), 3)
}

/** The lance along the ruler, from its gold butt cap up to where the point fits on. */
const drawLance = (canvas, f, tip, look) => {
  canvas.ellipse(...f.at(3), 4.5, 4.5, GOLD)
  grip(canvas, f, 5, 19, 8, BLUE_WRAP)
  // The shaft: thick by the hand, a little thinner toward the point, with a lit streak down one side.
  canvas.polygon(f.points([[28, 5], [tip - 26, 4], [tip - 26, -4], [28, -5]]), WOOD)
  pen(canvas, f.at(30, 2.5), f.at(tip - 28, 2), WOOD.light)
  // The vamplate: a steel cone that guards the hand, with a gold rim at its wide end and a shine.
  canvas.polygon(f.points([[18, 10], [21, 10], [33, 4.5], [33, -4.5], [21, -10], [18, -10]]), STEEL)
  canvas.polygon(f.points([[18, 10], [21, 10], [21, -10], [18, -10]]), GOLD)
  setGems(canvas, look, [f.at(19.5, 6), f.at(19.5, -6)])
  pen(canvas, f.at(22, 7), f.at(31, 3.5), SHINE)
  pen(canvas, f.at(22, -7), f.at(31, -3.5), STEEL.shade)
}

/**
 * The iron collar where the point fits on, then the point itself: a long
 * steel leaf that swells and comes to a sharp tip, a dark ridge down its
 * middle, and a bright shine along its lit edge.
 */
const drawLancePoint = (canvas, f, tip, look) => {
  canvas.polygon(f.points([[tip - 28, 5], [tip - 23, 5], [tip - 23, -5], [tip - 28, -5]]), IRON)
  pen(canvas, f.at(tip - 25.5, 4), f.at(tip - 25.5, -4), STEEL.light)
  tierTip(canvas, f.points([[tip - 23, 5], [tip - 14, 7.5], [tip, 0], [tip - 14, -7.5], [tip - 23, -5]]), look)
  pen(canvas, f.at(tip - 22, 0), f.at(tip - 2, 0), look.tip.shade)
  pen(canvas, f.at(tip - 21, 3), f.at(tip - 13, 5.2), look.tip.light)
  pen(canvas, f.at(tip - 13, 5.2), f.at(tip - 2, 0.6), look.tip.light)
}

/** A teal swallow-tailed flag tied to the shaft just below the point, blowing out to the left. */
const drawPennant = (canvas, f, tip) => {
  const from = tip - 29
  canvas.polygon(f.points([[from, 2], [from - 12, 2], [from - 15, 14], [from - 8, 9], [from - 3, 15]]), TEAL)
}

/**
 * The big heater shield in front of the weapon: a flat top, straight sides,
 * then curved edges down to a point. A rim in the tier's colour, blue face, then
 * the teal cross, its gem and a shine. On gem tiers, gems sit round the rim.
 */
const drawKiteShield = (canvas, look) => {
  const rim = [[2, 18], [48, 14], [50, 48], [47, 60], [40, 70], [26, 81], [12, 72], [5, 62], [2, 50]]
  const face = [[5, 21], [45, 17], [47, 47], [44, 58], [38, 67], [26, 76], [14, 69], [8, 60], [5, 49]]
  tierTip(canvas, rim, look)
  canvas.polygon(face, SHIELD_BLUE)
  setGems(canvas, look, [[4, 20], [46.5, 16.5], [48, 47], [3.5, 49], [26, 78.5]])
  canvas.rect(23, 23, 28, 66, TEAL)
  canvas.rect(10, 36, 42, 41, TEAL)
  gem(canvas, 25.5, 38.5, 4.5, '#e8f4ff')
  pen(canvas, [9, 24], [20, 23], SHINE)
  pen(canvas, [8, 26], [8, 52], tint(SHIELD_BLUE.base, 0.45))
}

/**
 * A holy mace: a wrapped handle and a flanged gold head with a glowing white halo and a blue gem.
 * Tier: the flanges (the striking edges); gems in the gold head round its big gem.
 */
const holyMace = (canvas, look) => {
  const f = frame([18, 78], [50, 20])
  canvas.ellipse(...f.at(2), 3.5, 3.5, GOLD)
  grip(canvas, f, 4, 22, 5, BLUE_WRAP)
  canvas.line(f.at(22), f.at(f.length - 6), 5, DARK_STEEL)
  // The halo behind the head.
  canvas.ellipse(51, 19, 18, 18, material('#fff6c8'), { edge: false, flat: true })
  canvas.ellipse(51, 19, 15, 15, material('#fffdf0'), { edge: false, flat: true })
  // Flanges around the head, then the head and its gem.
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6 + 0.3
    tierTip(canvas, [[51 + Math.cos(a - 0.35) * 7, 19 + Math.sin(a - 0.35) * 7], [51 + Math.cos(a) * 14, 19 + Math.sin(a) * 14], [51 + Math.cos(a + 0.35) * 7, 19 + Math.sin(a + 0.35) * 7]], look)
  }
  canvas.ellipse(51, 19, 8, 8, GOLD)
  gem(canvas, 51, 19, 3.5, '#4a78c8')
  setGems(canvas, look, [0, 1, 2].map((i) => [51.5 + Math.cos(0.3 + Math.PI / 6 + (i * Math.PI * 2) / 3) * 6, 19.5 + Math.sin(0.3 + Math.PI / 6 + (i * Math.PI * 2) / 3) * 6]))
  sparkle(canvas, 40, 8, 3)
  sparkle(canvas, 64, 32, 2)
}

/**
 * A great axe: a long wooden haft with gold bands and a huge double crescent blade at the top.
 * Tier: the curved cutting edge of each blade; gems in each blade's neck.
 */
const greatAxe = (canvas, look) => {
  const f = frame([12, 80], [56, 8])
  canvas.line(f.at(0), f.at(f.length), 6, WOOD)
  pen(canvas, f.at(2, 2), f.at(f.length - 2, 2), WOOD.light)
  for (const t of [8, 14, 50]) canvas.polygon(f.points([[t, 4], [t + 3, 4], [t + 3, -4], [t, -4]]), GOLD)
  // Each blade: a wide crescent, its neck on the haft and its cutting edge curving out.
  for (const side of [1, -1]) {
    const edge = []
    for (let i = 0; i <= 12; i++) {
      const a = -1 + (2 * i) / 12
      edge.push([62 + a * 18, side * (21 + (1 - a * a) * 6)])
    }
    canvas.polygon(f.points([[54, side * 4], [46, side * 14], ...edge, [78, side * 14], [70, side * 4]]), STEEL)
    drawAxeEdge(canvas, f, side, look)
    pen(canvas, ...f.points([[56, side * 9], [68, side * 9]]), STEEL.shade)
    setGems(canvas, look, [f.at(62, side * 12)])
  }
  canvas.polygon(f.points([[54, 5], [72, 5], [72, -5], [54, -5]]), DARK_STEEL)
  gem(canvas, ...f.at(63, 0), 3, '#f87171')
  sparkle(canvas, 64, 6, 3)
}

/**
 * One axe blade's cutting edge, in the tier's colour: a band about 3 pixels deep
 * that follows the blade's curved outer edge (the same curve as in greatAxe), with a lit line inside it.
 */
const drawAxeEdge = (canvas, f, side, look) => {
  const outer = []
  const inner = []
  for (let i = 0; i <= 12; i++) {
    const a = -1 + (2 * i) / 12
    const reach = 21 + (1 - a * a) * 6
    outer.push([62 + a * 18, side * reach])
    inner.unshift([62 + a * 16, side * (reach - 3.5)])
  }
  canvas.polygon(f.points([...outer, ...inner]), look.tip)
  pen(canvas, ...f.points([[50, side * 19.5], [62, side * 23.5]]), look.tip.light)
}

/**
 * A great hammer: a huge two-handed war hammer, bigger than the great axe. A long, thick
 * haft with a leather grip and an iron butt cap, steel langets running down from the head,
 * and a massive square steel head across the top: two flat striking faces, iron bands,
 * rivets and a gold band round its middle.
 * Tier: the two flat striking faces; gems in the gold band.
 */
const greatHammer = (canvas, look) => {
  const f = frame([14, 83], [50, 6])
  // The haft, thicker than the axe's, up into the head.
  canvas.line(f.at(0), f.at(70), 7, DARK_WOOD)
  pen(canvas, f.at(3, 2), f.at(52, 2), WOOD.light)
  // The iron butt cap and a long leather grip for two hands.
  canvas.polygon(f.points([[-2, 5], [5, 5], [5, -5], [-2, -5]]), IRON)
  canvas.polygon(f.points([[8, 4.5], [32, 4.5], [32, -4.5], [8, -4.5]]), LEATHER)
  for (let t = 10; t < 32; t += 4) pen(canvas, ...f.points([[t, 4], [t + 2, -4]]), LEATHER.shade)
  // Steel langets: strips bolted down the haft below the head, so it can't snap off.
  canvas.polygon(f.points([[40, 4.5], [57, 4.5], [57, -4.5], [40, -4.5]]), DARK_STEEL)
  for (const t of [44, 51]) canvas.ellipse(...f.at(t, 0), 1.4, 1.4, IRON, { edge: false })
  // The head: one big square block of steel across the haft...
  canvas.polygon(f.points([[58, 18], [78, 18], [78, -18], [58, -18]]), STEEL)
  // ...with a flat striking face flaring out at each end, a shade darker, with a lit rim.
  for (const side of [1, -1]) {
    tierTip(canvas, f.points([[55, side * 17], [81, side * 17], [81, side * 23], [55, side * 23]]), look)
    pen(canvas, ...f.points([[57, side * 22], [79, side * 22]]), look.tip.light)
  }
  // A gold band round the middle of the head, and rivets either side of it.
  canvas.polygon(f.points([[58, 3], [78, 3], [78, -3], [58, -3]]), GOLD)
  setGems(canvas, look, [f.at(63, 0), f.at(68, 0), f.at(73, 0)])
  for (const side of [10, -10]) for (const t of [62, 74]) canvas.ellipse(...f.at(t, side), 1.3, 1.3, IRON, { edge: false })
  // Shine along the lit top edge of the head.
  pen(canvas, ...f.points([[77, 15], [77, 5]]), SHINE)
  pen(canvas, ...f.points([[61, 14], [72, 14]]), STEEL.light)
  sparkle(canvas, 58, 6, 3)
}

/** Every hand weapon's picture, by gear id. */
export const HAND_WEAPONS = {
  'wooden-club': woodenClub,
  dagger,
  'short-sword': shortSword,
  'lance-and-shield': lanceAndShield,
  'holy-mace': holyMace,
  'great-axe': greatAxe,
  'great-hammer': greatHammer,
}
