/**
 * Small, light weapons (they used to be secondary weapons), drawn smaller
 * than the others: the parrying knife, throwing knives and hand crossbow.
 */
import { STEEL, DARK_STEEL, GOLD, WOOD, DARK_WOOD, OAK, LEATHER, RED_WRAP, STRING, frame, pen, sparkle, grip, blade } from './tools.mjs'
import { setGems, tierBladeEdges, tierTip } from './tier-parts.mjs'

// Each drawing gets the canvas and its tier's `look` (see tier-parts.mjs): the
// colour of its tips and edges, and the gem to set into its metal on gem tiers.

/**
 * A parrying knife: a short blade with a wide, hooked guard for catching blows.
 * Tier: the blade's edges and point; gems in the gold pommel and the guard's middle.
 */
const parryingKnife = (canvas, look) => {
  const f = frame([24, 66], [50, 24])
  canvas.ellipse(...f.at(2), 3, 3, GOLD)
  setGems(canvas, look, [f.at(2)])
  grip(canvas, f, 4, 14, 5, LEATHER)
  // The wide guard, with its tips bent forward to catch a blade.
  canvas.polygon(f.points([[13, 12], [17, 13], [20, 9], [17, 8], [16, 0], [17, -8], [20, -9], [17, -13], [13, -12], [14, 0]]), STEEL)
  setGems(canvas, look, [f.at(15, 0)])
  blade(canvas, f, 17, f.length + 2, 7)
  tierBladeEdges(canvas, f, 17, f.length + 2, 7, look)
  sparkle(canvas, ...f.at(f.length - 4, 2).map(Math.round), 2)
}

/**
 * Throwing knives: three small leaf-shaped blades fanned out, with red-wrapped handles.
 * Tier: each blade's edges and point; a gem in each steel pommel ring.
 */
const throwingKnives = (canvas, look) => {
  const knives = [
    [[22, 66], [40, 26]],
    [[30, 68], [48, 28]],
    [[38, 70], [56, 30]],
  ]
  for (const [from, to] of knives) {
    const f = frame(from, to)
    grip(canvas, f, 0, 12, 4, RED_WRAP)
    canvas.ellipse(...f.at(0), 2.5, 2.5, STEEL)
    setGems(canvas, look, [f.at(0)])
    blade(canvas, f, 12, f.length + 4, 7)
    tierBladeEdges(canvas, f, 12, f.length + 4, 7, look)
  }
  sparkle(canvas, 57, 28, 2)
}

/**
 * A hand crossbow: a short wooden stock, a small steel bow across the front and a bolt ready.
 * Tier: the bolt's head and the bow's two tips; a gem where the steel bow meets the stock.
 */
const handCrossbow = (canvas, look) => {
  const f = frame([20, 64], [54, 30])
  // The stock, with a curved grip at the back.
  canvas.polygon(f.points([[0, 4], [36, 3], [38, 0], [36, -3], [0, -4], [-2, 0]]), WOOD)
  canvas.polygon(f.points([[2, -3], [10, -3], [8, -12], [3, -12]]), DARK_WOOD)
  // The bow, across the front of the stock.
  const bow = frame(f.at(30, 18), f.at(30, -18))
  canvas.line(bow.at(0), bow.at(bow.length / 2, 5), 3, DARK_STEEL, { edge: false })
  canvas.line(bow.at(bow.length / 2, 5), bow.at(bow.length), 3, DARK_STEEL, { edge: false })
  // The bow's two tips, in the tier's colour.
  canvas.line(bow.at(0), bow.at(5, 1.6), 3, look.tip, { edge: false })
  canvas.line(bow.at(bow.length - 5, 1.6), bow.at(bow.length), 3, look.tip, { edge: false })
  // The string runs from each bow tip back to the nut, where the bolt sits.
  pen(canvas, f.at(30, 18), f.at(22, 0), STRING)
  pen(canvas, f.at(30, -18), f.at(22, 0), STRING)
  // The bolt along the top, with a steel head.
  canvas.line(f.at(18, 0), f.at(40, 0), 2, OAK, { edge: false })
  tierTip(canvas, f.points([[39, 3], [45, 0], [39, -3]]), look)
  setGems(canvas, look, [bow.at(bow.length / 2, 5)])
  sparkle(canvas, ...f.at(40, 6).map(Math.round), 2)
}


/** Every light weapon's picture, by gear id. */
export const LIGHT_WEAPONS = {
  'parrying-knife': parryingKnife,
  'throwing-knives': throwingKnives,
  'hand-crossbow': handCrossbow,
}
