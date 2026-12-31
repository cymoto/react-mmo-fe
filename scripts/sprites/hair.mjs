/**
 * The hair layer: one sheet per hair style and color, hair/<style>-<color>.png
 * (8 styles x 7 colors). Heroes only: a hero's body (body/<gender>-<skin>.png) is
 * bald, and the game stacks body, hero armor, hair and weapon.
 *
 * Every frame is drawn around the head joint of its pose (joints(pose).head in
 * frame.mjs, which sinks with the pose's bob), so the hair moves with the head
 * in every row. The head is a circle about 9 pixels each way round that point,
 * and the face is on its right side (the eye 5 pixels right of the middle).
 *
 * How a style is drawn:
 * 1. a big mass of hair over the whole skull (and down the back, for long styles),
 * 2. then the face is cut back out of it (see eraseFace), so the face always shows,
 * 3. then bangs, locks, a tie or a braid go on top.
 * The frame gets the usual dark outline afterwards (scripts/draw-sprite-sheets.mjs),
 * which also draws the hairline across the forehead.
 *
 * The styles are n's picks (src/config/heroLooks.ts):
 * men: short anime hair, spiky like Dragon Ball, a tall flat top;
 * women: a ponytail, a very long braid, a cute bob, medium hair with a middle part,
 * and long straight hair with straight bangs (like Alice from DDR).
 *
 * The helpers below are exported so a unique hero's own hair (like Noelani's,
 * scripts/sprites/unique/parts/noelaniHair.mjs) is drawn the same way.
 *
 * To add a style: add it to src/config/heroLooks.ts and scripts/sprites/heroLooks.mjs,
 * add a function here to STYLES, and run `node scripts/draw-sprite-sheets.mjs`.
 */
import { joints, material, tint } from './frame.mjs'
import { HAIR_COLORS } from './heroLooks.mjs'

/** A draw function for one hair sheet: style `style` (like 'bob') in color `color` (like 'teal'). */
export const hairDrawer = (style, color) => {
  const drawStyle = STYLES[style]
  if (!drawStyle) throw new Error(`No hair style "${style}" in scripts/sprites/hair.mjs.`)
  const mat = hairMaterial(color)
  return (canvas, pose) => {
    const [x, y] = joints(pose).head
    drawStyle(canvas, x, y, mat, pose)
  }
}

/** A hair color as a material: its light side worked out, its darker side from the look config. */
export const hairMaterial = (color) => {
  const { color: base, shade } = HAIR_COLORS[color]
  return { ...material(base), shade, edge: tint(shade, -0.3) }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** A colour no picture uses, painted where pixels should be wiped back to see-through. */
const WIPE = '#ff00fe'

/** Wipes every pixel inside a polygon back to see-through (so the body under the hair shows). */
export const erase = (canvas, points) => {
  canvas.polygon(points, { base: WIPE, light: WIPE, shade: WIPE, edge: WIPE })
  canvas.pixels.forEach((line, py) => line.forEach((color, px) => color === WIPE && canvas.set(px, py, null)))
}

/**
 * Cuts the face back out of the hair: everything in front of `front` (x offset from the
 * head's middle) and below `top` (y offset). With `ear`, the ear shows too (short men's styles).
 */
export const eraseFace = (canvas, x, y, { front = 1, top = -4.5, ear = false } = {}) => {
  erase(canvas, [[x + front, y + top], [x + 14, y + top], [x + 14, y + 14], [x + front, y + 14]])
  if (ear) erase(canvas, [[x - 4.5, y - 0.5], [x + front + 0.5, y - 0.5], [x + front + 0.5, y + 14], [x - 4.5, y + 14]])
}

/** A flat material of one colour, for thin strand lines and shines that shouldn't be shaded. */
export const flat = (color) => {
  return { base: color, light: color, shade: color, edge: color }
}

/** Thin darker lines through the hair, so it reads as strands. Each line is [from, to] as offsets from the head. */
export const strands = (canvas, x, y, mat, lines) => {
  for (const [[x0, y0], [x1, y1]] of lines) canvas.line([x + x0, y + y0], [x + x1, y + y1], 1, flat(mat.shade), { edge: false })
}

/** An anime shine: a short streak of the light colour on the top of the hair. Points are offsets from the head. */
export const shine = (canvas, x, y, mat, points) => {
  canvas.dots(points.map(([dx, dy]) => [x + dx, y + dy]), tint(mat.base, 0.55))
}

/** Points as offsets from the head's middle, turned into real points. */
export const around = (x, y, points) => {
  return points.map(([dx, dy]) => [x + dx, y + dy])
}

/** The hair over the whole skull: a round cap a little bigger than the head, low at the back. */
export const skullCap = (canvas, x, y, mat) => {
  canvas.ellipse(x - 0.5, y - 2.5, 10.5, 8.5, mat)
}

// ---------------------------------------------------------------------------
// Men's styles
// ---------------------------------------------------------------------------

/** Short anime hair: a round cap with pointed bangs over the forehead and little tufts sticking out the back. */
const short = (canvas, x, y, mat) => {
  // Tufts at the back and top, under the cap so they look like they stick out of it.
  for (const tuft of [[[-8, -8], [-13, -7], [-9, -4]], [[-9, -4], [-13, -1], [-9, 0]], [[-4, -10], [-6, -13], [0, -11]]]) {
    canvas.polygon(around(x, y, tuft), mat)
  }
  skullCap(canvas, x, y, mat)
  eraseFace(canvas, x, y, { ear: true })
  // Pointed bangs hanging over the forehead, short of the eyebrow.
  canvas.polygon(around(x, y, [[0, -6], [3, -9], [10, -6], [10.5, -1.5], [8.5, -4.5], [6.5, -5], [4.5, -4.5], [2.5, -0.5], [1, -4]]), mat)
  strands(canvas, x, y, mat, [[[-5, -8], [-8, -3]], [[0, -9], [-2, -5]]])
  shine(canvas, x, y, mat, [[-4, -8], [-3, -8], [-2, -9]])
}

/**
 * Spiky like Dragon Ball: big sharp spikes standing up and sweeping back from the
 * whole head, with a few spikes hanging down over the forehead.
 */
const spiky = (canvas, x, y, mat) => {
  const spikes = [
    [[-8, -2], [-15, -3], [-9, -6]],
    [[-9, -5], [-15, -10], [-6, -8]],
    [[-7, -8], [-10, -14], [-2, -9]],
    [[-3, -9], [-2, -15], [2, -9]],
    [[1, -9], [6, -15], [5, -7]],
    [[4, -8], [11, -12], [8, -4]],
  ]
  for (const spike of spikes) canvas.polygon(around(x, y, spike), mat)
  skullCap(canvas, x, y, mat)
  eraseFace(canvas, x, y, { ear: true })
  // Spiky bangs: three sharp points hanging down in front.
  canvas.polygon(around(x, y, [[0, -7], [4, -9], [10, -5], [11.5, 0], [8.5, -4.5], [6, -5], [4, -4.5], [2.5, 0], [1, -4]]), mat)
  strands(canvas, x, y, mat, [[[-6, -9], [-10, -12]], [[-1, -10], [-1, -13]], [[3, -10], [5, -13]], [[-7, -5], [-12, -8]]])
  shine(canvas, x, y, mat, [[-4, -9], [-3, -9], [-3, -10]])
}

/**
 * A tall flat top: a tall block of hair standing straight up with a dead flat top,
 * over sides cut very short (a fade, drawn in the darker shade so the skin shows through).
 */
const flattop = (canvas, x, y, mat) => {
  // The short sides and back: a close cap in the darker shade, down to just behind the ear.
  canvas.ellipse(x - 0.5, y - 2.5, 9.8, 8, { ...mat, base: mat.shade, light: mat.shade })
  // The block: straight up from the hairline to a flat top, a little narrower than the head.
  canvas.polygon(around(x, y, [[-8.5, -5], [-8, -13.5], [8, -13.5], [9.5, -6], [9.5, -4], [3, -4]]), mat)
  eraseFace(canvas, x, y, { ear: true })
  // The flat top catches the light all the way across.
  canvas.rect(x - 7, y - 12, x + 7, y - 12, flat(tint(mat.base, 0.45)), { edge: false })
  shine(canvas, x, y, mat, [[-6, -11], [-6, -10]])
}

// ---------------------------------------------------------------------------
// Women's styles
// ---------------------------------------------------------------------------

/** Bangs swept to the side over the forehead, falling toward the front. */
const sweptBangs = (canvas, x, y, mat) => {
  canvas.polygon(around(x, y, [[-1, -8], [4, -10], [10, -6], [10.5, -2], [8, -3.5], [5, -4.5], [1, -3.5]]), mat)
}

/** A ponytail: the hair pulled back to a tie high on the back of the head, and the tail swinging down from it. */
const ponytail = (canvas, x, y, mat, pose) => {
  const sway = pose.bob
  canvas.polygon(around(x, y, [[-8, -8], [-14, -6], [-17, 0], [-16 - sway, 8], [-13 - sway, 14], [-12, 8], [-11, 2], [-8, -3]]), mat)
  skullCap(canvas, x, y, mat)
  eraseFace(canvas, x, y)
  sweptBangs(canvas, x, y, mat)
  // The hair tie.
  canvas.ellipse(x - 9.5, y - 5.5, 1.8, 2, material('#3b2a4a'))
  strands(canvas, x, y, mat, [[[-14, -2], [-14, 8]], [[-4, -9], [-8, -6]]])
  shine(canvas, x, y, mat, [[-3, -9], [-2, -9], [-1, -10]])
}

/** A very long braid: the hair pulled back, then one thick braid hanging down the back past the waist, tied at the end. */
const braid = (canvas, x, y, mat) => {
  skullCap(canvas, x, y, mat)
  canvas.polygon(around(x, y, [[-10, -3], [-10, 4], [-7, 7], [-4, 4]]), mat)
  eraseFace(canvas, x, y)
  sweptBangs(canvas, x, y, mat)
  // The braid: plaits one under the other, nudged left and right in turn, from the nape down past the waist.
  for (let i = 0; i < 9; i++) {
    const side = i % 2 === 0 ? -0.8 : 0.8
    canvas.ellipse(x - 8.5 + side, y + 7 + i * 3, 2.4, 2, mat)
  }
  // The tie at the end, and the little tuft of loose hair under it.
  canvas.rect(x - 10, y + 33, x - 7, y + 33, material('#3b2a4a'), { edge: false })
  canvas.polygon(around(x, y, [[-10, 34], [-7, 34], [-6.5, 37], [-8.5, 36], [-10.5, 37]]), mat)
  shine(canvas, x, y, mat, [[-3, -9], [-2, -9], [-1, -10]])
}

/** A cute bob: round and full, cut straight at the chin, with blunt bangs and the hair round the cheek. */
const bob = (canvas, x, y, mat) => {
  canvas.ellipse(x - 1, y - 1, 11, 9.5, mat)
  // Cut at the chin, a little shorter at the back (the nape) than at the front, then the face cut out in front of the cheek hair.
  erase(canvas, around(x, y, [[-14, 4.5], [2, 7.5], [14, 7.5], [14, 14], [-14, 14]]))
  erase(canvas, around(x, y, [[2, -4.5], [14, -4.5], [14, 7.5], [2, 7.5]]))
  // The ends curl under: a darker line along the cut.
  canvas.line([x - 10, y + 4], [x + 1, y + 7], 1, flat(mat.shade), { edge: false })
  // Blunt bangs straight across, ending in a little curl at the front.
  canvas.rect(x + 1, y - 7, x + 9, y - 5, mat, { edge: false })
  canvas.polygon(around(x, y, [[8, -7], [10.5, -5], [10.5, -2], [9, -3]]), mat, { edge: false })
  strands(canvas, x, y, mat, [[[-6, -6], [-8, 5]], [[-2, -7], [-3, 5]]])
  shine(canvas, x, y, mat, [[-5, -8], [-4, -8], [-3, -9], [-2, -9]])
}

/**
 * Medium hair with a middle part: no bangs, the forehead shows in a V under the part,
 * the hair falls to the shoulders at the back and frames the face on the far side.
 */
const middlePart = (canvas, x, y, mat) => {
  skullCap(canvas, x, y, mat)
  // Down the back to the shoulders, the ends flicking out a little.
  canvas.polygon(around(x, y, [[-10, -3], [-11, 6], [-12.5, 11], [-6, 10], [-2, 9], [0, 3]]), mat)
  // The far side, framing the face down to the jaw.
  canvas.polygon(around(x, y, [[6, -8], [10, -5], [11, 2], [11.5, 8], [9, 7]]), mat)
  // The face, with the forehead showing in a V under the part.
  erase(canvas, around(x, y, [[1, -4.5], [3.5, -7.5], [8.5, -4.5], [8.5, 14], [1, 14]]))
  // The part: a dark line where the hair splits, and strands falling away from it both ways.
  strands(canvas, x, y, mat, [[[3, -10], [3, -8]], [[2, -8], [-4, -6]], [[-6, -4], [-8, 9]], [[-2, -2], [-3, 8]]])
  shine(canvas, x, y, mat, [[-3, -9], [-2, -9], [-4, -8]])
}

/**
 * Long straight hair (like Alice from DDR): straight, heavy bangs cut across the forehead,
 * the far side falling past the jaw, and a straight curtain down the back, cut square.
 */
const long = (canvas, x, y, mat) => {
  // The curtain down the back, cut straight across at the bottom.
  canvas.polygon(around(x, y, [[-10, -4], [-12, 4], [-12.5, 25], [-3, 25], [-2, 10], [0, 3]]), mat)
  skullCap(canvas, x, y, mat)
  // The far side, a straight lock past the jaw.
  canvas.polygon(around(x, y, [[7, -6], [10.5, -4], [11.5, 9], [9, 9]]), mat)
  erase(canvas, around(x, y, [[1, -4.5], [8.5, -4.5], [8.5, 14], [1, 14]]))
  // Straight bangs cut in a line just above the eyebrow.
  canvas.rect(x + 1, y - 7, x + 9, y - 5, mat, { edge: false })
  strands(canvas, x, y, mat, [[[-10, 0], [-10, 24]], [[-6, 4], [-6, 24]], [[-3, -6], [-5, 2]]])
  shine(canvas, x, y, mat, [[-4, -8], [-3, -8], [-2, -9], [-1, -9]])
}

/** Each hair style's draw function, by id (the ids in src/config/heroLooks.ts). */
const STYLES = {
  short,
  spiky,
  flattop,
  ponytail,
  braid,
  bob,
  'middle-part': middlePart,
  long,
}
