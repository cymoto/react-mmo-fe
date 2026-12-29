/**
 * Enemies whose still picture is made from their own sprite sheet (the
 * dragon boss Naeruhn, the Lich of Ehramast and its thralls, the Pirate Captain),
 * so the two never drift apart.
 */
import * as dragonSprite from '../sprites/enemies/dragon.mjs'
import * as lichSprite from '../sprites/enemies/lich.mjs'
import * as pirateCaptainSprite from '../sprites/enemies/pirate-captain.mjs'
import * as thrallSprite from '../sprites/enemies/thrall.mjs'
import { FRAME } from '../sprites/frame.mjs'
import { SIZE } from './shared.mjs'

/**
 * A still picture made from a sprite sheet's first idle frame: drawn 3/4 size
 * to fit 36 x 36, then turned round to face left like the other enemies.
 */
const fromSpriteSheet = (sprite) => {
  return (canvas) => {
    sprite.draw(shrunk(canvas, SIZE / FRAME), sprite.rows.idle[0])
    for (const row of canvas.pixels) row.reverse()
  }
}

/** A stand-in canvas that draws every shape `scale` times smaller onto the real one. */
const shrunk = (canvas, scale) => {
  const at = ([x, y]) => [x * scale, y * scale]
  return {
    ellipse: (cx, cy, rx, ry, mat, options) => canvas.ellipse(cx * scale, cy * scale, rx * scale, ry * scale, mat, options),
    polygon: (points, mat, options) => canvas.polygon(points.map(at), mat, options),
    line: (from, to, width, mat, options) => canvas.line(at(from), at(to), Math.max(1, width * scale), mat, options),
    rect: (x0, y0, x1, y1, mat, options) => canvas.polygon([at([x0, y0]), at([x1 + 1, y0]), at([x1 + 1, y1 + 1]), at([x0, y1 + 1])], mat, options),
    dots: (points, color) => canvas.dots(points.map((point) => at(point).map(Math.floor)), color),
  }
}

/** The pictures drawn from sprite sheets, by enemy kind. */
export const SPRITE_SHEET_PICTURES = {
  // Naeruhn, the dragon boss.
  dragon: fromSpriteSheet(dragonSprite),
  // The Lich of Ehramast: a robed skeleton king with an iron crown and a glowing green phylactery.
  lich: fromSpriteSheet(lichSprite),
  // A thrall: a hunched, grey-green corpse in rags, reaching out with both arms.
  thrall: fromSpriteSheet(thrallSprite),
  // The Pirate Captain (boarding battles): a bearded man in a navy coat and tricorn, with a cutlass and a pistol.
  pirate_captain: fromSpriteSheet(pirateCaptainSprite),
}
