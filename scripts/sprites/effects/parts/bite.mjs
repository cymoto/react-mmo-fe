/**
 * The jaws that every drake's bite effect shares (flame-bite, frost-bite,
 * venom-bite): a row of white fangs above and below that snap shut on the
 * target. Each bite file then adds its own burst of fire, frost or venom.
 * The frames are 32 x 32; C is the middle.
 */
export const C = 16

/** One fang, row by row from its root to its tip: how many pixels wide each row is (narrowing to a point). */
const FANG_ROWS = [4, 4, 4, 2, 2]

/**
 * Two rows of three fangs, `gap` pixels above and below the middle: the top
 * row points down, the bottom row points up, so a small gap is a closed bite.
 */
export const fangs = (canvas, gap, color = '#f8fafc') => {
  for (const x of [C - 9, C - 2, C + 5]) {
    fang(canvas, x, C - gap - FANG_ROWS.length, 1, color)
    fang(canvas, x, C + gap + FANG_ROWS.length - 1, -1, color)
  }
}

/** One fang with its root's left end at (x, rootY), pointing down (direction 1) or up (-1). */
const fang = (canvas, x, rootY, direction, color) => {
  FANG_ROWS.forEach((width, row) => {
    const left = x + (FANG_ROWS[0] - width) / 2
    for (let dx = 0; dx < width; dx++) canvas.set(left + dx, rootY + row * direction, color)
  })
}
