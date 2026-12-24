/** Small drawing helpers the armor bodies and heads share. */

/** A short white glint on the top left of a helmet or hood. */
export function shine(canvas, x, y) {
  canvas.dots([[x, y], [x + 1, y], [x - 1, y + 1], [x, y + 1], [x - 1, y + 2]], '#ffffff')
}

/** Points along part of an ellipse (for half domes). */
export function arcPoints(cx, cy, rx, ry, from, to) {
  const points = []
  for (let i = 0; i <= 24; i++) {
    const angle = from + ((to - from) * i) / 24
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)])
  }
  return points
}

/** Darkens every other 2 x 2 block of the figure inside a box, so chain mail looks like rings. */
export function ringPattern(canvas, x0, y0, x1, y1, color) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const filled = canvas.pixels[y]?.[x]
      if (filled && (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0) canvas.set(x, y, color)
    }
  }
}
