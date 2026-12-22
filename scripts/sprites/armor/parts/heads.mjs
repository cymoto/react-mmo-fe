/**
 * Hoods and helmets for the armor sprites. Each is drawn around the body's
 * head (joints(pose).head, a circle about 9 pixels across each way) and is a
 * little bigger, so the body's face and hair never peek out.
 *
 * The sprites face right, so the opening of a hood (and a helmet's eyes)
 * sits toward the right side of the head.
 */
import { material, tintMat } from '../../frame.mjs'
import { darkInside } from './layers.mjs'

/**
 * A pointed hood: the tip flops back a little, the inside is dark with two
 * glinting eyes (or a glowing visor slit), and a collar with a gem sits under it.
 */
export function hood(canvas, [hx, hy], look, { visor = false } = {}) {
  const at = (dx, dy) => [hx + dx, hy + dy]
  canvas.polygon(
    [at(-8, -14), at(-1, -12), at(5, -11), at(10, -6), at(11.5, 0), at(11, 7), at(8, 10.5), at(-8, 10.5), at(-11.5, 6), at(-11.5, -3), at(-9, -9)],
    look.main,
  )
  canvas.ellipse(hx + 3.5, hy + 2, 6.5, 6, darkInside(look.main.edge))
  if (visor) canvas.rect(hx - 1, hy + 1, hx + 8, hy + 2, look.trim, { edge: false })
  else glintingEyes(canvas, hx + 3.5, hy, look.eyes)
  collar(canvas, [hx, hy], look)
  shine(canvas, hx - 5, hy - 8)
}

/** A round steel helmet with a brim and nose guard, over a chain-mail hood that hangs to the shoulders. */
export function chainHelm(canvas, [hx, hy], look) {
  // The mail hood (the caller darkens its rings at the end, see ringPattern).
  canvas.ellipse(hx, hy + 1, 11.5, 11, look.main)
  canvas.ellipse(hx + 4, hy + 3.5, 5.5, 4.5, darkInside(look.main.edge))
  glintingEyes(canvas, hx + 4, hy + 2, look.eyes)
  // The helmet: a dome, a brim across the forehead, and a nose guard down the front.
  canvas.polygon(halfDome(hx, hy - 1, 11, 10), look.steel)
  canvas.rect(hx - 12, hy - 2, hx + 11, hy - 1, look.trim)
  canvas.rect(hx + 3, hy - 1, hx + 4, hy + 5, look.steel)
  shine(canvas, hx - 5, hy - 8)
}

/** A closed leather helmet with a strap, two round goggles and a face guard. */
export function leatherHelm(canvas, [hx, hy], look) {
  canvas.ellipse(hx, hy, 11, 10.5, look.main)
  canvas.rect(hx - 11, hy - 2, hx + 10, hy, look.trim)
  for (const dx of [1, 7]) goggle(canvas, hx + dx, hy - 1)
  canvas.polygon([[hx - 1, hy + 4], [hx + 11, hy + 3], [hx + 9, hy + 10], [hx, hy + 10.5]], tintMat(look.main, -0.18))
  shine(canvas, hx - 5, hy - 7)
}

/** Points along the top half of an ellipse, for a dome that stops at the brim. */
function halfDome(cx, cy, rx, ry) {
  const points = []
  for (let i = 0; i <= 24; i++) {
    const angle = Math.PI + (Math.PI * i) / 24
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)])
  }
  return points
}

/** The collar and gem clasp under a hood, covering the neck. */
function collar(canvas, [hx, hy], look) {
  canvas.polygon([[hx - 9, hy + 8], [hx + 10, hy + 8], [hx + 8, hy + 12], [hx - 7, hy + 12]], look.trim)
  canvas.ellipse(hx + 3.5, hy + 10, 1.5, 1.5, look.gem, { edge: false })
}

/** One round goggle: a metal ring with shining blue glass. */
function goggle(canvas, x, y) {
  canvas.ellipse(x, y, 3, 3, material('#6a6f7a'))
  canvas.ellipse(x, y, 1.8, 1.8, material('#7dd3fc'), { edge: false })
  canvas.dots([[Math.round(x) - 1, Math.round(y) - 1]], '#f0fffc')
}

/** Two small eyes glinting in the dark: each 2 pixels wide and 3 tall, darker at the top, with a white shine. */
function glintingEyes(canvas, cx, cy, color) {
  for (const ex of [Math.round(cx) - 3, Math.round(cx) + 2]) {
    const y = Math.round(cy)
    canvas.dots([[ex, y], [ex + 1, y]], tintDark(color))
    canvas.dots([[ex, y + 1], [ex + 1, y + 1], [ex, y + 2], [ex + 1, y + 2]], color)
    canvas.dots([[ex, y + 1]], '#ffffff')
  }
}

function tintDark(color) {
  return material(color).shade
}

/** A short white glint on the top left of a helmet or hood. */
function shine(canvas, x, y) {
  canvas.dots([[x, y], [x + 1, y], [x - 1, y + 1]], '#ffffff')
}
