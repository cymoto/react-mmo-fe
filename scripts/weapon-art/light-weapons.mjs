/**
 * Small, light weapons (they used to be secondary weapons), drawn smaller
 * than the others: the parrying knife, throwing knives and hand crossbow.
 */
import { STEEL, DARK_STEEL, GOLD, WOOD, DARK_WOOD, OAK, LEATHER, RED_WRAP, STRING, frame, pen, sparkle, grip, blade } from './tools.mjs'

/** A parrying knife: a short blade with a wide, hooked guard for catching blows. */
function parryingKnife(canvas) {
  const f = frame([24, 66], [50, 24])
  canvas.ellipse(...f.at(2), 3, 3, GOLD)
  grip(canvas, f, 4, 14, 5, LEATHER)
  // The wide guard, with its tips bent forward to catch a blade.
  canvas.polygon(f.points([[13, 12], [17, 13], [20, 9], [17, 8], [16, 0], [17, -8], [20, -9], [17, -13], [13, -12], [14, 0]]), STEEL)
  blade(canvas, f, 17, f.length + 2, 7)
  sparkle(canvas, ...f.at(f.length - 4, 2).map(Math.round), 2)
}

/** Throwing knives: three small leaf-shaped blades fanned out, with red-wrapped handles. */
function throwingKnives(canvas) {
  const knives = [
    [[22, 66], [40, 26]],
    [[30, 68], [48, 28]],
    [[38, 70], [56, 30]],
  ]
  for (const [from, to] of knives) {
    const f = frame(from, to)
    grip(canvas, f, 0, 12, 4, RED_WRAP)
    canvas.ellipse(...f.at(0), 2.5, 2.5, STEEL)
    blade(canvas, f, 12, f.length + 4, 7)
  }
  sparkle(canvas, 57, 28, 2)
}

/** A hand crossbow: a short wooden stock, a small steel bow across the front and a bolt ready. */
function handCrossbow(canvas) {
  const f = frame([20, 64], [54, 30])
  // The stock, with a curved grip at the back.
  canvas.polygon(f.points([[0, 4], [36, 3], [38, 0], [36, -3], [0, -4], [-2, 0]]), WOOD)
  canvas.polygon(f.points([[2, -3], [10, -3], [8, -12], [3, -12]]), DARK_WOOD)
  // The bow, across the front of the stock.
  const bow = frame(f.at(30, 18), f.at(30, -18))
  canvas.line(bow.at(0), bow.at(bow.length / 2, 5), 3, DARK_STEEL, { edge: false })
  canvas.line(bow.at(bow.length / 2, 5), bow.at(bow.length), 3, DARK_STEEL, { edge: false })
  // The string runs from each bow tip back to the nut, where the bolt sits.
  pen(canvas, f.at(30, 18), f.at(22, 0), STRING)
  pen(canvas, f.at(30, -18), f.at(22, 0), STRING)
  // The bolt along the top, with a steel head.
  canvas.line(f.at(18, 0), f.at(40, 0), 2, OAK, { edge: false })
  canvas.polygon(f.points([[39, 3], [45, 0], [39, -3]]), STEEL)
  sparkle(canvas, ...f.at(44, 2).map(Math.round), 2)
}


/** Every light weapon's picture, by gear id. */
export const LIGHT_WEAPONS = {
  'parrying-knife': parryingKnife,
  'throwing-knives': throwingKnives,
  'hand-crossbow': handCrossbow,
}
