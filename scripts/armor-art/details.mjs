/** Small drawing helpers the armor bodies and heads share. */

/** A short white glint on the top left of a helmet or hood. */
export const shine = (canvas, x, y) => {
  canvas.dots([[x, y], [x + 1, y], [x - 1, y + 1], [x, y + 1], [x - 1, y + 2]], '#ffffff')
}

/** Points along part of an ellipse (for half domes). */
export const arcPoints = (cx, cy, rx, ry, from, to) => {
  const points = []
  for (let i = 0; i <= 24; i++) {
    const angle = from + ((to - from) * i) / 24
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)])
  }
  return points
}

/** Darkens every other 2 x 2 block of the figure inside a box, so chain mail looks like rings. */
export const ringPattern = (canvas, x0, y0, x1, y1, color) => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const filled = canvas.pixels[y]?.[x]
      if (filled && (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0) canvas.set(x, y, color)
    }
  }
}

/**
 * A small gem set into the armor (gem tiers only): a 2 x 2 stone with a light
 * corner, a dark corner and a white glint, ringed by the gem's own dark edge so
 * it still reads when it sits on trim of the same colour.
 * (x, y) is the stone's top-left pixel. `gem` is a material (see material()).
 */
export const smallGem = (canvas, x, y, gem) => {
  const ring = [[x - 1, y], [x - 1, y + 1], [x + 2, y], [x + 2, y + 1], [x, y - 1], [x + 1, y - 1], [x, y + 2], [x + 1, y + 2]]
  canvas.dots(ring, gem.edge)
  canvas.dots([[x + 1, y], [x, y + 1]], gem.base)
  canvas.dots([[x + 1, y + 1]], gem.shade)
  canvas.dots([[x, y]], '#ffffff')
}

/** Sets a small gem at each spot, when the armor has small gems (`gems` is null below the gem tiers). */
export const smallGems = (canvas, gems, spots) => {
  if (!gems) return
  for (const [x, y] of spots) smallGem(canvas, x, y, gems)
}
