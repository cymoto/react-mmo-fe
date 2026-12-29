/**
 * A tiny 3 x 5 pixel font, for writing labels on the sprite template guides
 * (scripts/draw-sprite-templates.mjs). Each letter is 5 strings of 3
 * characters: '#' is a filled pixel, '.' is empty.
 */

const GLYPHS = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'],
  N: ['##.', '#.#', '#.#', '#.#', '#.#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#.#', '#.#', '###', '###', '#.#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['##.', '..#', '.#.', '#..', '###'],
  3: ['##.', '..#', '.#.', '..#', '##.'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '##.', '..#', '##.'],
  6: ['.##', '#..', '###', '#.#', '###'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'],
  9: ['###', '#.#', '###', '..#', '##.'],
  '-': ['...', '...', '###', '...', '...'],
  ',': ['...', '...', '...', '.#.', '#..'],
  '(': ['.#.', '#..', '#..', '#..', '.#.'],
  ')': ['.#.', '..#', '..#', '..#', '.#.'],
  ' ': ['...', '...', '...', '...', '...'],
}

/** How many pixels wide and tall one letter is before scaling, and the gap after it. */
export const GLYPH_WIDTH = 3
export const GLYPH_HEIGHT = 5
const GAP = 1

/** How wide a line of text is, in pixels, at a scale. */
export const textWidth = (text, scale) => {
  return text.length * (GLYPH_WIDTH + GAP) * scale - GAP * scale
}

/**
 * Writes text onto a grid of colours with its top-left at (x, y).
 * Each font pixel becomes a scale x scale square. Unknown letters are left blank.
 */
export const drawText = (grid, text, x, y, scale, color) => {
  ;[...text.toUpperCase()].forEach((letter, i) => {
    const glyph = GLYPHS[letter] ?? GLYPHS[' ']
    const left = x + i * (GLYPH_WIDTH + GAP) * scale
    glyph.forEach((line, gy) => [...line].forEach((pixel, gx) => pixel === '#' && fillSquare(grid, left + gx * scale, y + gy * scale, scale, color)))
  })
}

/** Fills a width x height box of the grid with its top-left at (x, y). Anything off the grid is skipped. */
export const fillBox = (grid, x, y, width, height, color) => {
  for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) if (grid[y + dy]?.[x + dx] !== undefined) grid[y + dy][x + dx] = color
}

/** Fills a size x size square of the grid. */
export const fillSquare = (grid, x, y, size, color) => {
  fillBox(grid, x, y, size, size, color)
}
