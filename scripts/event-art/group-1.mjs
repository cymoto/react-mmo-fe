/**
 * Quest event pictures, group 1: beggar, bell, bridge, candle_circle, caravan, chapel, coin,
 * cove, crypt and deserter. Each is 384 x 216 pixel art drawn by scripts/draw-event-art.mjs.
 *
 * How a scene is built, back to front (like layers of paper in a stage set):
 *   1. the sky, as flat bands of colour with a checkerboard "dither" where two bands meet
 *      (old games did this to fake a smooth gradient with few colours),
 *   2. far hills, then nearer hills, each a wavy line filled down to the ground,
 *   3. the ground with a sprinkle of lighter and darker pixels for texture,
 *   4. the buildings, props and people, each made of shaded shapes from the shared canvas
 *      (light comes from the top left, so shapes are lighter there),
 *   5. last, glows from lanterns or candles, which tint whatever is already painted.
 *
 * Every random-looking detail (stars, pebbles, grass) comes from a seeded random number
 * maker, so running the script twice draws exactly the same pictures.
 */
import { material, tint } from '../pixel-canvas.mjs'
import { HEIGHT, WIDTH } from './pieces.mjs'

// ---------------------------------------------------------------------------
// Colour and randomness helpers
// ---------------------------------------------------------------------------

/** A seeded random number maker: each call gives the next number from 0 up to 1. */
const seeded = (seed) => {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** '#rrggbb' as [red, green, blue]. */
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** [red, green, blue] as '#rrggbb'. */
const toHex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`

/** A colour part of the way (t from 0 to 1) from colour a to colour b. */
const mix = (a, b, t) => {
  const from = toRgb(a)
  const to = toRgb(b)
  return toHex(from.map((v, i) => v + (to[i] - v) * t))
}

/** The colour already painted at a pixel (black where nothing is). */
const colorAt = (c, x, y) => c.pixels[y]?.[x] ?? '#000000'

// ---------------------------------------------------------------------------
// Flat painting helpers (no shading)
// ---------------------------------------------------------------------------

/** Fills a box (corners included) with one flat colour. */
const fill = (c, x0, y0, x1, y1, color) => {
  for (let y = Math.round(y0); y <= Math.round(y1); y++) {
    for (let x = Math.round(x0); x <= Math.round(x1); x++) c.set(x, y, color)
  }
}

/** A flat-coloured material, for shapes that shouldn't be shaded (night silhouettes, glass). */
const flat = (color) => ({ base: color, light: color, shade: color, edge: color })

/** Shape options: shaded, but no darker edge line. */
const SOFT = { edge: false }

/** Shape options: one flat colour, no edge line. */
const FLAT = { edge: false, flat: true }

/** A row of pixels one pixel thick, from x0 to x1. */
const hline = (c, x0, x1, y, color) => fill(c, x0, y, x1, y, color)

/** A column of pixels one pixel thick, from y0 to y1. */
const vline = (c, x, y0, y1, color) => fill(c, x, y0, x, y1, color)

/** A one-pixel line between two points (a crack, a rope, a twig). */
const thinLine = (c, [x0, y0], [x1, y1], color) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= steps; i++) c.set(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color)
}

/** A rope or chain that sags between two points, like a hanging washing line. */
const sagLine = (c, [x0, y0], [x1, y1], sag, color, thickness = 1) => {
  const points = sagPoints([x0, y0], [x1, y1], sag)
  points.forEach(([x, y]) => fill(c, x, y, x, y + thickness - 1, color))
  return points
}

/** The points of a sagging line, one for each x: a parabola that dips by `sag` in the middle. */
const sagPoints = ([x0, y0], [x1, y1], sag) => {
  const points = []
  for (let x = Math.round(x0); x <= Math.round(x1); x++) {
    const t = (x - x0) / Math.max(1, x1 - x0)
    points.push([x, Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t))])
  }
  return points
}

/** Scatters single pixels of the given colours over a box (gravel, grass, stars, dust). */
const speckle = (c, x0, y0, x1, y1, random, count, colors) => {
  for (let i = 0; i < count; i++) {
    const x = Math.round(x0 + random() * (x1 - x0))
    const y = Math.round(y0 + random() * (y1 - y0))
    c.set(x, y, colors[Math.floor(random() * colors.length)])
  }
}

/**
 * Tints what's already painted inside an ellipse toward a colour, strongest at the centre.
 * The strength is rounded to a few steps so the glow shows as crisp rings, which looks like
 * pixel art instead of a blurry photo filter.
 */
const glow = (c, cx, cy, rx, ry, color, strength = 0.5, steps = 4) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
      if (d >= 1 || y < 0 || y >= HEIGHT || x < 0 || x >= WIDTH) continue
      const t = Math.ceil((1 - d) * steps) / steps
      c.set(x, y, mix(colorAt(c, x, y), color, t * strength))
    }
  }
}

/** Darkens what's already painted inside an ellipse (a shadow on the ground under someone). */
const shadow = (c, cx, cy, rx, ry, amount = 0.35, color = '#120c18') => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && y >= 0 && y < HEIGHT) c.set(x, y, mix(colorAt(c, x, y), color, amount))
    }
  }
}

/** Tints everything inside a polygon toward a colour (a beam of moonlight, a patch of shade). */
const tintPolygon = (c, points, color, amount) => {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      if (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH && insidePolygon(points, x + 0.5, y + 0.5)) c.set(x, y, mix(colorAt(c, x, y), color, amount))
    }
  }
}

/** The even-odd rule: a point is inside if a line from it crosses the polygon's edges an odd number of times. */
const insidePolygon = (points, x, y) => {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// ---------------------------------------------------------------------------
// Sky and land
// ---------------------------------------------------------------------------

/** Sky colours, top to bottom, for each time of day. */
const SKIES = {
  day: ['#2f5f9e', '#3b70b0', '#4d83c0', '#6497cc', '#7eaad6', '#9cc0e0', '#bcd6e8'],
  dusk: ['#2c2348', '#45295a', '#6a3160', '#93405f', '#bb5a5c', '#dc7a5c', '#f0a062', '#f8c47a'],
  night: ['#070b1c', '#0b1126', '#0f1730', '#141e3c', '#1a2748', '#223156'],
}

/**
 * Paints the sky from y0 to y1 as bands of colour. Near the bottom of each band a few pixels
 * of the next colour are mixed in (a checkerboard), so the bands blend without blurring.
 */
const sky = (c, colors, y0 = 0, y1 = HEIGHT - 1) => {
  const bandHeight = (y1 - y0 + 1) / colors.length
  for (let y = y0; y <= y1; y++) {
    const position = (y - y0) / bandHeight
    const band = Math.min(colors.length - 1, Math.floor(position))
    const next = colors[Math.min(colors.length - 1, band + 1)]
    const through = position - band
    for (let x = 0; x < WIDTH; x++) c.set(x, y, useNextBand(x, y, through) ? next : colors[band])
  }
}

/** Whether a pixel near a band's bottom takes the next band's colour: more of them the lower it is. */
const useNextBand = (x, y, through) => {
  if (through > 0.88) return (x + y) % 4 !== 0
  if (through > 0.76) return (x + y) % 2 === 0
  if (through > 0.64) return x % 4 === 0 && y % 2 === 0
  return false
}

/** Stars: single pixels, a few brighter ones with a little cross of light. */
const stars = (c, random, count, y1) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = Math.floor(random() * y1)
    const bright = random() < 0.12
    c.set(x, y, bright ? '#fff6d8' : random() < 0.5 ? '#c8d0f0' : '#8a96c8')
    if (bright) c.dots([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#8a96c8')
  }
}

/** A puffy cloud: overlapping flat ellipses, light on top and a shadow underneath. */
const cloud = (c, x, y, width, { top = '#f4f8fc', under = '#c8d6e6' } = {}) => {
  const puffs = [[0, 0, 0.3], [0.25, -0.35, 0.28], [0.5, -0.15, 0.32], [0.75, 0.05, 0.25], [-0.25, 0.1, 0.22]]
  puffs.forEach(([dx, dy, r]) => c.ellipse(x + dx * width, y + dy * width * 0.4 + 2, r * width, r * width * 0.55, flat(under), FLAT))
  puffs.forEach(([dx, dy, r]) => c.ellipse(x + dx * width, y + dy * width * 0.4, r * width * 0.92, r * width * 0.48, flat(top), FLAT))
}

/** A long thin streak of cloud (dusk skies), lit on its top edge. */
const streak = (c, x, y, length, body, rim) => {
  c.ellipse(x, y, length / 2, 3.5, flat(body), FLAT)
  c.ellipse(x - length / 8, y - 1, length / 3, 1.5, flat(rim), FLAT)
}

/** The heights of a wavy hilltop line, one for each x, made from a few sine waves added up. */
const ridgeLine = (y, amp, seed) =>
  Array.from({ length: WIDTH }, (_, x) =>
    Math.round(y + amp * (0.6 * Math.sin(x / 41 + seed) + 0.3 * Math.sin(x / 15 + seed * 2.3) + 0.1 * Math.sin(x / 6 + seed * 5.1))),
  )

/**
 * A line of hills: filled from the wavy top down to `bottom`. Slopes that face left (toward
 * the light) get a lighter rim along the top. Returns the top line so props can stand on it.
 */
const hills = (c, { y, amp, seed, color, rim, bottom = HEIGHT - 1 }) => {
  const top = ridgeLine(y, amp, seed)
  top.forEach((h, x) => {
    vline(c, x, h, bottom, color)
    const facesLight = (top[x + 1] ?? h) > h || (top[x - 1] ?? h) > h
    if (rim && facesLight) vline(c, x, h, h + 1, rim)
  })
  return top
}

/** A few blades of grass sticking up from a point. */
const tuft = (c, x, y, color, light) => {
  c.dots([[x, y], [x, y - 1], [x, y - 2], [x - 1, y], [x - 2, y - 1], [x + 1, y], [x + 2, y - 1], [x + 2, y - 2]], color)
  c.dots([[x, y - 3], [x + 3, y - 3]], light)
}

/** Sprinkles grass tufts over a box. */
const grassTufts = (c, x0, y0, x1, y1, random, count, color, light) => {
  for (let i = 0; i < count; i++) tuft(c, Math.round(x0 + random() * (x1 - x0)), Math.round(y0 + random() * (y1 - y0)), color, light)
}

/** A small pebble: a tiny shaded oval with its shadow to the bottom right. */
const pebble = (c, x, y, size, color) => {
  shadow(c, x + 1, y + 1, size + 0.5, size * 0.6 + 0.5, 0.3)
  c.ellipse(x, y, size, size * 0.65, material(color), SOFT)
}

// ---------------------------------------------------------------------------
// Stone, wood and other surfaces
// ---------------------------------------------------------------------------

/**
 * A wall of bricks or stone blocks. Each block gets a slightly different shade, a light top
 * and left edge (facing the light) and a dark bottom and right edge, with mortar between.
 */
const bricks = (c, x0, y0, x1, y1, { base, mortar, width = 16, height = 8, random, variance = 0.08 }) => {
  fill(c, x0, y0, x1, y1, mortar)
  for (let row = 0, y = y0; y <= y1; row++, y += height) {
    const offset = row % 2 ? -Math.floor(width / 2) : 0
    for (let x = x0 + offset; x <= x1; x += width) {
      const box = [Math.max(x, x0), y, Math.min(x + width - 2, x1), Math.min(y + height - 2, y1)]
      block(c, box, tint(base, (random() - 0.5) * 2 * variance), random)
    }
  }
}

/** One brick or stone block, shaded, with now and then a chip or crack. */
const block = (c, [x0, y0, x1, y1], tone, random) => {
  if (x1 < x0 || y1 < y0) return
  fill(c, x0, y0, x1, y1, tone)
  hline(c, x0, x1, y0, tint(tone, 0.16))
  vline(c, x0, y0, y1, tint(tone, 0.1))
  hline(c, x0, x1, y1, tint(tone, -0.2))
  vline(c, x1, y0, y1, tint(tone, -0.14))
  if (random() < 0.18) c.dots([[x0 + Math.floor(random() * (x1 - x0)), y0 + 1 + Math.floor(random() * Math.max(1, y1 - y0 - 1))]], tint(tone, -0.3))
}

/** Wooden planks running across (a wagon side, a jetty), each with a grain line or two. */
const planks = (c, x0, y0, x1, y1, base, plankHeight, random) => {
  for (let y = y0, i = 0; y <= y1; y += plankHeight, i++) {
    const tone = tint(base, (random() - 0.5) * 0.16)
    const bottom = Math.min(y + plankHeight - 1, y1)
    fill(c, x0, y, x1, bottom, tone)
    hline(c, x0, x1, y, tint(tone, 0.18))
    hline(c, x0, x1, bottom, tint(tone, -0.35))
    for (let g = 0; g < (x1 - x0) / 18; g++) {
      const gx = x0 + Math.floor(random() * (x1 - x0 - 8))
      hline(c, gx, gx + 4 + Math.floor(random() * 8), y + 1 + Math.floor(random() * Math.max(1, plankHeight - 2)), tint(tone, -0.16))
    }
  }
}

/** A cart wheel: an iron rim, a wooden ring, spokes and a hub, lit from the top left. */
const wheel = (c, cx, cy, r) => {
  c.ellipse(cx, cy, r, r, material('#3a3236'))
  c.ellipse(cx, cy, r - 2, r - 2, material('#7a5232'), SOFT)
  c.ellipse(cx, cy, r - 5, r - 5, flat('#2a1c18'), FLAT)
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + 0.2
    c.line([cx, cy], [cx + Math.cos(angle) * (r - 4), cy + Math.sin(angle) * (r - 4)], 2, material('#8a6038'), SOFT)
  }
  c.ellipse(cx, cy, r * 0.22 + 1, r * 0.22 + 1, material('#5a5a66'))
  c.dots([[cx - 1, cy - 1]], '#b8b8c4')
}

/** Flagstones on a floor seen at an angle: lines spread out toward the viewer from a far point. */
const flagstones = (c, y0, y1, vanishX, base, line, random) => {
  fill(c, 0, y0, WIDTH - 1, y1, base)
  speckle(c, 0, y0, WIDTH - 1, y1, random, 900, [tint(base, 0.08), tint(base, -0.12)])
  // The rows get taller toward the viewer, the way a tiled floor looks in real life.
  for (let y = y0, gap = 4; y <= y1; gap += 3, y += gap) hline(c, 0, WIDTH - 1, y, line)
  for (let i = -12; i <= 12; i++) thinLine(c, [vanishX + i * 14, y0], [vanishX + i * 70, y1], line)
}

// ---------------------------------------------------------------------------
// People and bones
// ---------------------------------------------------------------------------

/**
 * A traveller standing and facing right, about 60 pixels tall, feet at (x, feet).
 * `look` picks the colours: skin, hair, tunic, trousers, boots, belt and cloak.
 */
const traveller = (c, x, feet, look) => {
  shadow(c, x + 3, feet, 15, 3.5)
  c.polygon([[x - 11, feet - 44], [x + 3, feet - 46], [x + 1, feet - 6], [x - 16, feet - 8]], material(look.cloak), SOFT)
  legs(c, x, feet, look)
  c.polygon([[x - 9, feet - 42], [x + 9, feet - 42], [x + 11, feet - 18], [x - 10, feet - 18]], material(look.tunic))
  thinLine(c, [x - 3, feet - 36], [x - 5, feet - 20], tint(look.tunic, -0.3))
  thinLine(c, [x + 4, feet - 34], [x + 6, feet - 20], tint(look.tunic, -0.25))
  fill(c, x - 10, feet - 25, x + 10, feet - 23, look.belt)
  c.dots([[x + 2, feet - 24], [x + 3, feet - 24]], '#d8b860')
  c.line([x - 6, feet - 40], [x - 9, feet - 24], 5, material(look.tunic))
  c.line([x + 6, feet - 40], [x + 12, feet - 27], 5, material(look.tunic))
  c.ellipse(x + 12, feet - 25, 2.5, 2.5, material(look.skin), SOFT)
  c.ellipse(x - 9, feet - 22, 2.5, 2.5, material(look.skin), SOFT)
  head(c, x + 1, feet - 50, look)
}

/** Two legs in trousers and boots, standing a little apart. */
const legs = (c, x, feet, look) => {
  c.rect(x - 7, feet - 20, x - 2, feet - 5, material(look.trousers))
  c.rect(x + 1, feet - 20, x + 6, feet - 5, material(look.trousers))
  c.polygon([[x - 8, feet - 7], [x - 1, feet - 7], [x + 1, feet], [x - 8, feet]], material(look.boots))
  c.polygon([[x, feet - 7], [x + 7, feet - 7], [x + 10, feet], [x, feet]], material(look.boots))
}

/** A head facing right: face, ear, hair, one eye with a brow, a nose and a mouth. */
const head = (c, x, y, look) => {
  c.rect(x - 2, y + 6, x + 2, y + 9, material(look.skin), SOFT)
  c.ellipse(x, y, 7, 8, material(look.skin))
  c.polygon([[x - 8, y - 3], [x - 4, y - 9], [x + 5, y - 9], [x + 8, y - 4], [x + 2, y - 5], [x - 3, y - 2], [x - 6, y + 4], [x - 8, y + 3]], material(look.hair))
  c.dots([[x - 3, y + 1], [x - 3, y + 2]], tint(look.skin, -0.3))
  c.dots([[x + 4, y - 1], [x + 4, y]], '#22181a')
  c.dots([[x + 3, y - 3], [x + 4, y - 3], [x + 5, y - 3]], tint(look.hair, -0.2))
  c.dots([[x + 7, y + 2]], tint(look.skin, -0.25))
  c.dots([[x + 3, y + 5], [x + 4, y + 5]], tint(look.skin, -0.4))
}

/**
 * A hooded figure in a long cloak, facing right, feet at (x, feet). Only a shadowed face
 * shows inside the hood. `hold` can be 'lantern' (held out in front) or 'crate' (carried).
 */
const hoodedFigure = (c, x, feet, cloak, { hold, skin = '#b88a6a', height = 56 } = {}) => {
  const top = feet - height
  shadow(c, x + 3, feet, 14, 3)
  c.polygon([[x - 7, top + 14], [x + 7, top + 14], [x + 13, feet], [x - 13, feet]], material(cloak))
  for (const fold of [-6, -1, 5]) thinLine(c, [x + fold * 0.6, top + 22], [x + fold * 1.3, feet - 2], tint(cloak, -0.32))
  c.ellipse(x, top + 8, 9, 10, material(cloak))
  c.ellipse(x + 3, top + 10, 5, 6, flat(tint(cloak, -0.6)), FLAT)
  c.dots([[x + 4, top + 9], [x + 6, top + 9], [x + 5, top + 12]], tint(skin, -0.2))
  if (hold === 'lantern') lanternInHand(c, x + 14, top + 30, cloak)
  if (hold === 'crate') crate(c, x - 2, top + 18, 22, 16, seeded(x))
}

/** An arm reaching forward with a lantern hanging from the hand. */
const lanternInHand = (c, x, y, cloak) => {
  c.line([x - 12, y - 10], [x - 1, y - 4], 4, material(cloak))
  lantern(c, x, y)
}

/** A hanging lantern: an iron frame and handle around a warm flame. */
const lantern = (c, x, y) => {
  thinLine(c, [x, y - 8], [x, y - 4], '#3a3236')
  c.rect(x - 3, y - 4, x + 3, y + 4, material('#3a3236'))
  fill(c, x - 2, y - 2, x + 2, y + 3, '#ffd27a')
  c.dots([[x, y], [x, y + 1], [x - 1, y + 1]], '#fff6d0')
  hline(c, x - 4, x + 4, y - 5, '#4a4246')
}

/** A wooden crate with planks and a cross brace. */
const crate = (c, x, y, w, h, random) => {
  planks(c, x, y, x + w, y + h, '#8a5e34', 4, random)
  thinLine(c, [x + 1, y + 1], [x + w - 1, y + h - 1], '#5e3c20')
  thinLine(c, [x + 1, y + 2], [x + w - 1, y + h], '#a87a48')
  edgeBox(c, x, y, x + w, y + h, '#4a2e18')
}

/** A one-pixel box outline (a crate's frame, a window frame). */
const edgeBox = (c, x0, y0, x1, y1, color) => {
  hline(c, x0, x1, y0, color)
  hline(c, x0, x1, y1, color)
  vline(c, x0, y0, y1, color)
  vline(c, x1, y0, y1, color)
}

/** Bone colours: a warm off-white, with a darker shade for the creases. */
const BONE = '#e6dcc0'
const BONE_SHADE = '#a89a7c'

/**
 * A skull about 2r wide: a domed cranium, dark eye sockets (with glowing eyes if `eyes` is a
 * colour), a nose hole and a row of teeth. `open` drops the jaw a few pixels.
 */
const skull = (c, x, y, r, { eyes, open = 0 } = {}) => {
  c.ellipse(x, y, r, r * 0.9, material(BONE))
  c.rect(x - r * 0.55, y + r * 0.5 + open, x + r * 0.55, y + r * 0.95 + open, material(BONE))
  const socket = Math.max(1, Math.round(r * 0.28))
  for (const side of [-1, 1]) {
    const ex = Math.round(x + side * r * 0.4)
    const ey = Math.round(y + r * 0.05)
    fill(c, ex - socket, ey - socket + 1, ex + socket - 1, ey + socket, '#1e1620')
    if (eyes) c.dots([[ex - 1, ey], [ex, ey], [ex - 1, ey + 1]], eyes)
  }
  c.dots([[Math.round(x), Math.round(y + r * 0.42)], [Math.round(x) - 1, Math.round(y + r * 0.42)]], '#3a2e2a')
  for (let tx = Math.round(x - r * 0.45); tx <= x + r * 0.45; tx += 2) vline(c, tx, Math.round(y + r * 0.55 + open), Math.round(y + r * 0.75 + open), BONE_SHADE)
  if (open) hline(c, Math.round(x - r * 0.45), Math.round(x + r * 0.45), Math.round(y + r * 0.5 + open / 2), '#1e1620')
}

/** A single bone, like a thigh bone: a shaft with a knob at each end. */
const bone = (c, [x0, y0], [x1, y1], thickness = 2) => {
  c.line([x0, y0], [x1, y1], thickness, material(BONE), SOFT)
  c.ellipse(x0, y0, thickness, thickness, material(BONE), SOFT)
  c.ellipse(x1, y1, thickness, thickness, material(BONE), SOFT)
}

/** A rib cage: a spine with curved ribs on each side. */
const ribcage = (c, x, y, width, height) => {
  for (let i = 0; i < 4; i++) {
    const ry = y + 2 + i * (height / 4)
    const half = width / 2 - i * 0.8
    sagLine(c, [x - half, ry], [x - 1, ry - 1], 2, BONE)
    sagLine(c, [x + 1, ry - 1], [x + half, ry], 2, BONE)
  }
  c.line([x, y], [x, y + height], 2, material(BONE), SOFT)
}

/** A bony hand with fingers spread, the palm at (x, y). */
const boneHand = (c, x, y) => {
  c.ellipse(x, y, 2, 2, material(BONE), SOFT)
  for (const [dx, dy] of [[-3, -3], [-1, -5], [1, -5], [3, -3], [4, 0]]) thinLine(c, [x, y], [x + dx, y + dy], BONE)
}

// ---------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------

/** The beggar: an old man with a bowl, sitting against a wall on a sunny road; a traveller nearby. */
const beggar = (c) => {
  const random = seeded(11)
  sky(c, SKIES.day, 0, 118)
  cloud(c, 60, 26, 60)
  cloud(c, 300, 18, 46)
  cloud(c, 210, 40, 30)
  hills(c, { y: 104, amp: 8, seed: 1, color: '#86a2bc', rim: '#9ab4ca' })
  hills(c, { y: 116, amp: 6, seed: 4, color: '#5f8c68', rim: '#78a47a' })
  roadGround(c, random)
  roadsideHouse(c, random)
  beggarFigure(c, 196, 146)
  traveller(c, 84, 192, { skin: '#e0b088', hair: '#5a3a24', tunic: '#3e6aa8', trousers: '#4a3e36', boots: '#3a2a20', belt: '#6a4424', cloak: '#6a3a3a' })
}

/** A dusty road with a grass verge, wheel ruts and pebbles. */
const roadGround = (c, random) => {
  fill(c, 0, 124, WIDTH - 1, HEIGHT - 1, '#a8885e')
  fill(c, 0, 124, WIDTH - 1, 128, '#6e9a5a')
  grassTufts(c, 0, 125, WIDTH - 1, 131, random, 90, '#4e7a44', '#8ab86c')
  for (let band = 0; band < 3; band++) fill(c, 0, 160 + band * 20, WIDTH - 1, 179 + band * 20, tint('#a8885e', -0.05 * (band + 1)))
  speckle(c, 0, 132, WIDTH - 1, HEIGHT - 1, random, 1400, ['#c4a478', '#8a6c48', '#967a52'])
  for (const y of [170, 200]) sagLine(c, [0, y], [WIDTH - 1, y + 4], 6, '#86683e', 2)
  for (let i = 0; i < 26; i++) pebble(c, Math.floor(random() * WIDTH), 150 + Math.floor(random() * 64), 1 + random() * 1.6, '#a89c8c')
}

/** A plastered roadside house with a red tile roof, a shuttered window and a plank door. */
const roadsideHouse = (c, random) => {
  fill(c, 118, 64, 306, 146, '#d8c6a2')
  speckle(c, 118, 64, 306, 146, random, 700, ['#e4d4b4', '#c8b48e'])
  bricks(c, 214, 76, 244, 94, { base: '#b0805c', mortar: '#a08a6a', width: 10, height: 6, random })
  edgeBox(c, 213, 75, 245, 95, '#bca888')
  fill(c, 118, 64, 306, 70, '#a8946e')
  fill(c, 118, 138, 306, 146, '#b4a07a')
  thinLine(c, [250, 70], [254, 82], '#a8946e')
  thinLine(c, [254, 82], [251, 92], '#a8946e')
  tileRoof(c, 110, 46, 314, 66)
  shutteredWindow(c, 146, 84)
  plankDoor(c, 262, 92, random)
  fill(c, 116, 146, 308, 147, '#7a6448')
}

/** A roof of red clay tiles: rows of half-round tiles, lighter on their top-left. */
const tileRoof = (c, x0, y0, x1, y1) => {
  c.polygon([[x0 + 8, y0], [x1 - 8, y0], [x1, y1], [x0, y1]], material('#a03c2c'))
  for (let y = y0 + 3; y < y1; y += 5) {
    hline(c, x0 + 4, x1 - 4, y + 3, '#6e2418')
    for (let x = x0 + 4 + (y % 2) * 4; x < x1 - 4; x += 8) c.dots([[x, y], [x + 1, y], [x, y + 1]], '#d06a4c')
  }
  hline(c, x0, x1, y1, '#5a1c12')
  hline(c, x0 + 8, x1 - 8, y0, '#c85a42')
}

/** A small window with open green shutters and a dark inside. */
const shutteredWindow = (c, x, y) => {
  fill(c, x, y, x + 22, y + 22, '#2a2230')
  hline(c, x, x + 22, y + 11, '#5a4a3a')
  vline(c, x + 11, y, y + 22, '#5a4a3a')
  c.rect(x - 11, y - 1, x - 1, y + 23, material('#4e7a5a'))
  c.rect(x + 23, y - 1, x + 33, y + 23, material('#4e7a5a'))
  for (const sx of [x - 11, x + 23]) for (let sy = y + 3; sy < y + 22; sy += 4) hline(c, sx + 2, sx + 8, sy, '#3a5e44')
  fill(c, x - 2, y + 23, x + 24, y + 25, '#b8a280')
}

/** A wooden plank door with iron hinges and a ring handle. */
const plankDoor = (c, x, y, random) => {
  fill(c, x - 3, y - 3, x + 27, y + 54, '#a8946e')
  for (let px = x; px < x + 24; px += 6) {
    const tone = tint('#7a4e2c', (random() - 0.5) * 0.15)
    c.rect(px, y, px + 5, y + 54, material(tone), SOFT)
  }
  for (const hy of [y + 8, y + 40]) fill(c, x, hy, x + 16, hy + 2, '#3a3236')
  c.ellipse(x + 19, y + 28, 2, 2, material('#3a3236'))
}

/** The old beggar: bald, white-bearded, in a patched cloak, holding out a wooden bowl. */
const beggarFigure = (c, x, ground) => {
  shadow(c, x + 4, ground, 24, 4)
  // A walking stick leaning on the wall behind him.
  c.line([x - 22, ground - 2], [x - 12, ground - 52], 3, material('#6a4628'), SOFT)
  // His folded legs and cloak, a lumpy mound on the ground.
  c.polygon([[x - 16, ground - 30], [x + 4, ground - 34], [x + 20, ground - 6], [x + 22, ground], [x - 20, ground]], material('#7a5a3a'))
  c.rect(x - 8, ground - 18, x + 1, ground - 9, material('#8e7246'), SOFT)
  c.rect(x + 6, ground - 12, x + 14, ground - 5, material('#5e6a48'), SOFT)
  c.dots([[x - 8, ground - 18], [x - 6, ground - 18], [x - 4, ground - 18], [x - 2, ground - 18], [x + 6, ground - 12], [x + 8, ground - 12], [x + 10, ground - 12]], '#3a2a1a')
  thinLine(c, [x - 4, ground - 28], [x - 10, ground - 2], '#5a3e26')
  thinLine(c, [x + 4, ground - 26], [x + 12, ground - 4], '#5a3e26')
  // Bare feet peeking out.
  c.ellipse(x + 22, ground - 2, 3, 2, material('#c89a74'), SOFT)
  // His arm reaching out with the bowl.
  c.line([x + 2, ground - 30], [x + 20, ground - 22], 5, material('#7a5a3a'))
  c.ellipse(x + 22, ground - 21, 2.5, 2.5, material('#d8a880'), SOFT)
  c.polygon([[x + 18, ground - 26], [x + 34, ground - 26], [x + 31, ground - 20], [x + 21, ground - 20]], material('#8a5a2a'))
  hline(c, x + 19, x + 33, ground - 26, '#5a3418')
  // His head: bald and lined, with a long white beard, looking up at the traveller.
  c.ellipse(x - 2, ground - 44, 8, 9, material('#d8a880'))
  c.polygon([[x - 8, ground - 42], [x + 5, ground - 41], [x + 4, ground - 28], [x - 1, ground - 24], [x - 7, ground - 30]], material('#e8e4dc'))
  c.dots([[x - 7, ground - 47], [x - 8, ground - 46], [x - 8, ground - 45], [x + 4, ground - 47], [x + 5, ground - 46]], '#e8e4dc')
  c.dots([[x - 6, ground - 46], [x - 5, ground - 46]], '#2a1e1a')
  c.dots([[x - 7, ground - 49], [x - 4, ground - 49], [x - 2, ground - 51], [x + 1, ground - 51]], '#b4825e')
  c.dots([[x - 4, ground - 38], [x - 3, ground - 38]], '#8a6a5a')
  c.dots([[x - 2, ground - 53], [x - 4, ground - 52]], '#f0c8a0')
}

/** The bell tower: an old stone tower with a bronze bell and a hanging rope, over a green valley. */
const bell = (c) => {
  const random = seeded(22)
  sky(c, SKIES.day, 0, 130)
  cloud(c, 200, 30, 54)
  cloud(c, 330, 50, 36)
  birds(c, [[160, 34], [176, 28], [186, 38]])
  hills(c, { y: 108, amp: 10, seed: 2, color: '#8aa4c0', rim: '#a2b8d0' })
  hills(c, { y: 124, amp: 5, seed: 7, color: '#6c9a6a', rim: '#84b07c' })
  valley(c, random)
  hillside(c, random)
  tower(c, 36, 30, random)
}

/** A few birds far away, each a little V. */
const birds = (c, points) => {
  points.forEach(([x, y]) => c.dots([[x - 3, y - 1], [x - 2, y], [x - 1, y], [x, y + 1], [x + 1, y], [x + 2, y], [x + 3, y - 1]], '#2a3448'))
}

/** The valley floor: a patchwork of fields, a winding river and a far village with red roofs. */
const valley = (c, random) => {
  fill(c, 0, 128, WIDTH - 1, 170, '#7eaa6c')
  const fieldColors = ['#8cb46e', '#a8b862', '#6e9c5e', '#c0b46a', '#96ba78']
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = 130 + Math.floor(random() * 34)
    const w = 14 + Math.floor(random() * 24)
    fill(c, x, y, x + w, y + 3 + Math.floor(random() * 4), fieldColors[i % fieldColors.length])
  }
  const river = sagPoints([150, 128], [384, 168], -14)
  river.forEach(([x, y], i) => {
    const wiggle = Math.round(3 * Math.sin(i / 14))
    fill(c, x + wiggle - 3, y - 1, x + wiggle + 3, y + 2, '#5a8cc0')
    if (i % 7 < 3) c.set(x + wiggle - 1, y, '#b8d8f0')
  })
  for (const [x, y] of [[262, 132], [276, 130], [292, 134], [306, 131], [284, 139], [320, 137]]) farHouse(c, x, y)
  hedgeRows(c, random)
}

/** A tiny far-off house: a pale wall under a red roof. */
const farHouse = (c, x, y) => {
  fill(c, x, y, x + 8, y + 5, '#e0d4bc')
  fill(c, x + 6, y, x + 8, y + 5, '#b8ac94')
  c.polygon([[x - 1, y], [x + 4, y - 5], [x + 10, y], [x + 9, y + 1], [x - 1, y + 1]], material('#b04a36'), SOFT)
  c.dots([[x + 2, y + 2]], '#3a2a2a')
}

/** Dark lines of hedges and little round trees between the fields. */
const hedgeRows = (c, random) => {
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = 134 + Math.floor(random() * 32)
    c.ellipse(x, y, 3, 2.5, material('#3e6e44'), SOFT)
  }
}

/** The grassy hill in front, rising to the left where the tower stands, with flowers. */
const hillside = (c, random) => {
  const top = Array.from({ length: WIDTH }, (_, x) => Math.round(150 + 34 * (x / WIDTH) ** 1.6 + 2 * Math.sin(x / 9)))
  top.forEach((h, x) => {
    vline(c, x, h, HEIGHT - 1, '#4e8a48')
    vline(c, x, h, h + 1, '#7cba62')
  })
  for (let y = 176; y < HEIGHT; y += 14) fill(c, 0, y, WIDTH - 1, y + 13, tint('#4e8a48', -0.04 * ((y - 176) / 14)))
  top.forEach((h, x) => vline(c, x, h, h + 1, '#7cba62'))
  speckle(c, 0, 150, WIDTH - 1, HEIGHT - 1, random, 1600, ['#5e9a52', '#3e7a3c', '#6aa858'])
  grassTufts(c, 0, 168, WIDTH - 1, HEIGHT - 2, random, 90, '#3a6e36', '#8ac46c')
  speckle(c, 110, 172, WIDTH - 1, HEIGHT - 1, random, 70, ['#f4e070', '#f0f0f0', '#e88aa8'])
}

/** The abandoned bell tower: stone blocks with moss and ivy, an open belfry and a broken roof. */
const tower = (c, x, top, random) => {
  const right = x + 64
  shadow(c, x + 40, 186, 46, 7, 0.4)
  bricks(c, x, top + 26, right, 186, { base: '#9a9488', mortar: '#6a645c', width: 13, height: 8, random, variance: 0.12 })
  bricks(c, right - 12, top + 26, right, 186, { base: '#77716a', mortar: '#55504a', width: 13, height: 8, random, variance: 0.08 })
  belfry(c, x + 12, top + 32)
  rope(c, x + 30, top + 66, 170)
  doorway(c, x + 18, 150)
  moss(c, x, top + 26, right, 186, random)
  pointedRoof(c, x - 6, top - 14, right + 6, top + 28, random)
  rubble(c, [[x - 10, 186], [x + 74, 188], [x + 84, 184], [x - 4, 190]])
}

/** The open arch at the top of the tower, with the bronze bell hanging inside. */
const belfry = (c, x, y) => {
  fill(c, x, y + 10, x + 36, y + 36, '#1e1a22')
  c.ellipse(x + 18, y + 10, 18, 11, flat('#1e1a22'), FLAT)
  fill(c, x - 2, y + 36, x + 38, y + 39, '#b8b2a6')
  c.line([x + 4, y + 6], [x + 32, y + 6], 3, material('#5a3e26'), SOFT)
  c.polygon([[x + 13, y + 9], [x + 23, y + 9], [x + 26, y + 26], [x + 30, y + 31], [x + 6, y + 31], [x + 10, y + 26]], material('#b88a3a'))
  hline(c, x + 6, x + 30, y + 31, '#6a4a1a')
  vline(c, x + 12, y + 12, y + 28, '#f0d07a')
  c.ellipse(x + 18, y + 33, 2, 2, material('#6a4a1a'))
}

/** The bell rope hanging straight down, a little frayed at the end. */
const rope = (c, x, y0, y1) => {
  for (let y = y0; y <= y1; y++) c.dots([[x, y], [x + 1, y]], y % 3 === 0 ? '#8a6a3a' : '#c0a060')
  c.dots([[x - 1, y1 + 1], [x + 2, y1 + 1], [x, y1 + 2]], '#c0a060')
}

/** The dark arched doorway at the foot of the tower, the rope's end showing inside. */
const doorway = (c, x, y) => {
  fill(c, x, y, x + 26, y + 36, '#1e1a22')
  c.ellipse(x + 13, y, 13, 9, flat('#1e1a22'), FLAT)
  for (let i = -1; i <= 1; i++) c.dots([[x + 13 + i * 9, y - 9 + Math.abs(i) * 2]], '#c8c2b6')
}

/** Moss patches and ivy creeping up the stones. */
const moss = (c, x0, y0, x1, y1, random) => {
  speckle(c, x0, y1 - 30, x1, y1, random, 160, ['#5a7a44', '#6e9050', '#4a6a3a'])
  for (let i = 0; i < 4; i++) {
    let vx = x0 + 4 + Math.floor(random() * (x1 - x0 - 8))
    for (let vy = y1; vy > y1 - 40 - random() * 50; vy -= 2) {
      vx += Math.round((random() - 0.5) * 2)
      c.dots([[vx, vy], [vx + 1, vy - 1]], '#3e6a34')
      if (random() < 0.3) c.dots([[vx - 1, vy], [vx + 2, vy - 1]], '#6aa050')
    }
  }
}

/** A pointed roof of red tiles with a few tiles missing (showing dark rafters), and a bent weathervane. */
const pointedRoof = (c, x0, y0, x1, y1, random) => {
  const mid = (x0 + x1) / 2
  c.polygon([[mid, y0], [x1, y1], [x0, y1]], material('#9a3a2c'))
  for (let y = y0 + 6; y < y1; y += 5) {
    const half = ((y - y0) / (y1 - y0)) * ((x1 - x0) / 2)
    hline(c, mid - half + 2, mid + half - 2, y, '#6a2218')
  }
  for (let i = 0; i < 5; i++) {
    const hy = y0 + 14 + Math.floor(random() * (y1 - y0 - 18))
    const hx = mid - 10 + Math.floor(random() * 24)
    fill(c, hx, hy, hx + 3, hy + 2, '#2a1a1a')
  }
  hline(c, x0 - 2, x1 + 2, y1, '#4a1810')
  thinLine(c, [mid, y0], [mid + 3, y0 - 12], '#3a3236')
  thinLine(c, [mid + 3, y0 - 12], [mid + 11, y0 - 10], '#3a3236')
  c.dots([[mid + 4, y0 - 11], [mid + 9, y0 - 9]], '#5a5256')
}

/** Fallen stones lying at the foot of a wall. */
const rubble = (c, points) => points.forEach(([x, y], i) => c.ellipse(x, y, 4 + (i % 2) * 2, 3, material('#8a847a')))

/** The bridge of bones: ribs and thigh bones lashed with rope, sagging over a chasm at dusk. */
const bridge = (c) => {
  const random = seeded(33)
  sky(c, SKIES.dusk, 0, 130)
  c.ellipse(250, 104, 22, 22, flat('#fbd88a'), FLAT)
  glow(c, 250, 104, 70, 40, '#ffd080', 0.35)
  streak(c, 80, 40, 90, '#7a3a62', '#a85a6e')
  streak(c, 300, 58, 70, '#94425e', '#c86a64')
  streak(c, 190, 74, 50, '#b0505c', '#e08a68')
  hills(c, { y: 100, amp: 12, seed: 3, color: '#6a3a64', rim: '#8a4a6a' })
  hills(c, { y: 114, amp: 8, seed: 6, color: '#4a2c54', rim: '#64386a' })
  chasm(c)
  cliff(c, [[0, 122], [96, 120], [108, 128], [112, 216], [0, 216]], random)
  cliff(c, [[384, 118], [288, 121], [276, 130], [270, 216], [384, 216]], random)
  boneBridge(c, 106, 290, 126, random)
}

/** The deep chasm: darker the lower it goes, with far walls and wisps of mist. */
const chasm = (c) => {
  const bands = ['#3a2448', '#30203e', '#261a34', '#1c1428', '#140e1e', '#0e0a16']
  bands.forEach((color, i) => fill(c, 0, 120 + i * 16, WIDTH - 1, 135 + i * 16, color))
  fill(c, 0, 216 - 16, WIDTH - 1, 215, '#0a0710')
  c.polygon([[112, 128], [150, 140], [160, 216], [112, 216]], material('#2a1c36'), SOFT)
  c.polygon([[272, 128], [238, 142], [230, 216], [272, 216]], material('#24182e'), SOFT)
  for (const [y, w] of [[150, 120], [176, 150], [196, 110]]) {
    for (let x = 192 - w / 2; x < 192 + w / 2; x += 2) c.set(Math.round(x), y + Math.round(Math.sin(x / 9) * 2), '#5a4670')
  }
}

/** A rocky cliff: a shaded rock face with layers, cracks and dry grass on top. */
const cliff = (c, points, random) => {
  c.polygon(points, material('#6e4c5a'))
  const xs = points.map((p) => p[0])
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  for (let y = 134; y < HEIGHT; y += 9 + Math.floor(random() * 5)) {
    for (let x = x0; x <= x1; x++) if (insidePolygon(points, x + 0.5, y + 0.5) && Math.sin(x / 7 + y) > -0.6) c.set(x, y + Math.round(Math.sin(x / 11) * 1.5), '#4e3442')
  }
  speckle(c, x0, 126, x1, HEIGHT - 1, random, 260, ['#8a6474', '#54384a'])
  for (let x = x0; x <= x1; x += 1 + Math.floor(random() * 3)) {
    const y = topOf(points, x)
    if (y !== null) c.dots([[x, y - 1], [x, y - 2 - Math.floor(random() * 2)]], random() < 0.5 ? '#a8865a' : '#c8a06a')
  }
}

/** The top edge of a polygon at a given x (the first pixel going down that's inside it). */
const topOf = (points, x) => {
  for (let y = 0; y < HEIGHT; y++) if (insidePolygon(points, x + 0.5, y + 0.5)) return y
  return null
}

/** The bridge itself: thigh-bone posts with skulls, two hand ropes and a deck of ribs. */
const boneBridge = (c, x0, x1, y, random) => {
  const deck = sagPoints([x0, y], [x1, y - 2], 24)
  const left = sagPoints([x0, y - 26], [x1, y - 28], 22)
  for (let i = 0; i < deck.length; i += 12) thinLine(c, left[i], deck[i], '#8a6a46')
  sagLine(c, [x0, y - 26], [x1, y - 28], 22, '#9a7a52', 2)
  sagLine(c, [x0, y + 1], [x1, y - 1], 24, '#7a5a3a', 2)
  deck.forEach(([x, dy], i) => {
    if (i % 6 !== 0 || random() < 0.08) return
    c.line([x, dy - 2], [x + 2, dy + 4], 3, material(BONE), SOFT)
    c.dots([[x, dy], [x + 1, dy]], '#7a5a3a')
  })
  for (const px of [x0 - 6, x0 + 2, x1 - 2, x1 + 6]) bone(c, [px, y - 34], [px, y + 4], 3)
  skull(c, x0 - 6, y - 40, 6)
  skull(c, x1 + 6, y - 42, 6)
  windLines(c, [[150, 92], [200, 84], [320, 96]])
}

/** Short pale streaks that show the wind blowing. */
const windLines = (c, points) => points.forEach(([x, y]) => {
  hline(c, x, x + 14, y, '#d88a8a')
  hline(c, x + 6, x + 22, y + 3, '#c87a82')
})

/** The circle of candles: a hooded skeleton chanting in a ring of green candles in a burial vault. */
const candleCircle = (c) => {
  const random = seeded(44)
  vaultWall(c, random)
  flagstones(c, 124, HEIGHT - 1, 192, '#3a3048', '#2a2236', random)
  const ring = candleRing()
  ring.filter((p) => p.back).forEach((p) => candle(c, p))
  floorRunes(c)
  hoodedSkeleton(c, 192, 170)
  ring.filter((p) => !p.back).forEach((p) => candle(c, p))
  twitchingBones(c)
  glow(c, 192, 150, 170, 80, '#5cff8a', 0.3, 5)
  ring.forEach((p) => glow(c, p.x, p.y - p.height - 3, 9, 9, '#a8ffb8', 0.45, 3))
  cobweb(c, 0, 0, 1)
  cobweb(c, WIDTH - 1, 0, -1)
}

/** The vault's back wall: dark stone with two pillars and arched niches holding skulls. */
const vaultWall = (c, random) => {
  bricks(c, 0, 0, WIDTH - 1, 124, { base: '#3e3452', mortar: '#241e30', width: 18, height: 9, random })
  for (const nx of [96, 288]) {
    fill(c, nx - 18, 50, nx + 18, 92, '#17121e')
    c.ellipse(nx, 50, 18, 14, flat('#17121e'), FLAT)
    fill(c, nx - 20, 92, nx + 20, 95, '#5a5070')
    skull(c, nx - 7, 85, 5)
    skull(c, nx + 7, 85, 5)
  }
  for (const px of [18, 366]) {
    c.rect(px - 14, 0, px + 14, 132, material('#4a405e'))
    fill(c, px - 18, 0, px + 18, 8, '#5a5070')
    fill(c, px - 18, 124, px + 18, 132, '#5a5070')
  }
  fill(c, 0, 120, WIDTH - 1, 124, '#2a2236')
}

/** Where the candles stand: spaced around an ellipse on the floor, the far ones smaller. */
const candleRing = () =>
  Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2 + 0.11
    const y = 166 + Math.sin(angle) * 26
    return { x: 192 + Math.cos(angle) * 118, y, height: Math.round(8 + (y - 140) / 6 + (i % 3) * 2), back: Math.sin(angle) < 0 }
  })

/** One candle: a pale wax stick with drips, a wick and a green flame with a bright middle. */
const candle = (c, { x, y, height }) => {
  const cx = Math.round(x)
  const top = Math.round(y - height)
  shadow(c, cx + 2, y, 5, 1.5, 0.4)
  c.rect(cx - 2, top, cx + 2, Math.round(y), material('#d8e0c8'), SOFT)
  c.dots([[cx - 2, top + 2], [cx - 2, top + 3], [cx + 2, top + 1], [cx + 2, top + 2], [cx + 2, top + 3]], '#eef4e0')
  c.dots([[cx, top - 1]], '#2a2a2a')
  c.ellipse(cx, top - 4, 2, 3.5, flat('#4cd876'), FLAT)
  c.dots([[cx, top - 4], [cx, top - 3]], '#e8ffe8')
}

/** A faint green circle and marks drawn on the floor inside the candles. */
const floorRunes = (c) => {
  for (let i = 0; i < 360; i++) {
    const angle = (i / 360) * Math.PI * 2
    c.set(Math.round(192 + Math.cos(angle) * 96), Math.round(166 + Math.sin(angle) * 20), '#3c8a5a')
  }
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    const x = Math.round(192 + Math.cos(angle) * 84)
    const y = Math.round(166 + Math.sin(angle) * 16)
    c.dots([[x, y], [x + 1, y - 1], [x + 2, y], [x + 1, y + 1]], '#5cc88a')
  }
}

/** The chanting skeleton: a purple robe, a skull with green eyes inside the hood, bony arms raised. */
const hoodedSkeleton = (c, x, feet) => {
  shadow(c, x, feet, 24, 4, 0.5)
  c.polygon([[x - 12, feet - 58], [x + 12, feet - 58], [x + 24, feet], [x - 24, feet]], material('#4a2a6a'))
  for (const fold of [-12, -4, 4, 12]) thinLine(c, [x + fold * 0.4, feet - 50], [x + fold, feet - 2], '#2e1846')
  hline(c, x - 24, x + 24, feet, '#2a1640')
  for (const side of [-1, 1]) {
    c.line([x + side * 10, feet - 54], [x + side * 26, feet - 70], 6, material('#4a2a6a'))
    c.line([x + side * 26, feet - 70], [x + side * 32, feet - 82], 2, material(BONE), SOFT)
    boneHand(c, x + side * 32, feet - 84)
  }
  c.ellipse(x, feet - 66, 13, 14, material('#4a2a6a'))
  c.ellipse(x, feet - 64, 9, 10, flat('#150c20'), FLAT)
  skull(c, x, feet - 65, 7, { eyes: '#7dffa0', open: 2 })
  c.line([x - 6, feet - 50], [x + 6, feet - 50], 2, material('#9a7a3a'), SOFT)
}

/** Bones on the floor, with little curved marks showing that they're twitching. */
const twitchingBones = (c) => {
  const bones = [[[118, 196], [134, 192]], [[256, 200], [272, 204]], [[160, 186], [168, 180]], [[60, 190], [76, 186]], [[312, 186], [326, 190]]]
  bones.forEach(([a, b]) => {
    bone(c, a, b, 2)
    c.dots([[a[0] - 2, a[1] - 5], [a[0] - 3, a[1] - 6], [b[0] + 2, b[1] - 5], [b[0] + 3, b[1] - 6]], '#8affb0')
  })
  skull(c, 226, 192, 5)
  skull(c, 92, 202, 5)
  c.dots([[220, 184], [219, 183], [232, 184], [233, 183]], '#8affb0')
}

/** A cobweb in a top corner: threads fanning out with a few rings across them. */
const cobweb = (c, x, y, direction) => {
  for (let i = 0; i <= 4; i++) {
    const angle = (i / 4) * (Math.PI / 2)
    thinLine(c, [x, y], [x + direction * Math.cos(angle) * 34, y + Math.sin(angle) * 34], '#6a6280')
  }
  for (const r of [12, 22, 32]) {
    for (let i = 0; i < 4; i++) {
      const a0 = (i / 4) * (Math.PI / 2)
      const a1 = ((i + 1) / 4) * (Math.PI / 2)
      sagLine(c, ...[[x + direction * Math.cos(a0) * r, y + Math.sin(a0) * r], [x + direction * Math.cos(a1) * r, y + Math.sin(a1) * r]].sort((p, q) => p[0] - q[0]), 2, '#5a5270')
    }
  }
}

/** The bone caravan: a horse-drawn wagon of caged, rattling skeletons with a humming hooded driver. */
const caravan = (c) => {
  const random = seeded(55)
  sky(c, SKIES.dusk, 0, 128)
  streak(c, 90, 36, 110, '#6a3160', '#93405f')
  streak(c, 290, 52, 80, '#93405f', '#bb5a5c')
  hills(c, { y: 104, amp: 10, seed: 5, color: '#6a3a64', rim: '#80466a' })
  hills(c, { y: 120, amp: 6, seed: 9, color: '#4e3050', rim: '#643c5e' })
  duskRoad(c, random)
  wagonOfCages(c, 36, 150, random)
  horse(c, 300, 182)
  driver(c, 262, 128)
  musicNotes(c, [[282, 96], [294, 86], [272, 82]])
  glow(c, 286, 112, 40, 34, '#ffb060', 0.35)
}

/** A road at dusk: purple-brown dirt with ruts, dry grass along the edge and stones. */
const duskRoad = (c, random) => {
  fill(c, 0, 124, WIDTH - 1, HEIGHT - 1, '#7a5a4e')
  for (let band = 0; band < 4; band++) fill(c, 0, 150 + band * 18, WIDTH - 1, 167 + band * 18, tint('#7a5a4e', -0.06 * (band + 1)))
  fill(c, 0, 124, WIDTH - 1, 130, '#6a5a3e')
  grassTufts(c, 0, 126, WIDTH - 1, 134, random, 70, '#8a7a4a', '#c8a86a')
  speckle(c, 0, 134, WIDTH - 1, HEIGHT - 1, random, 1200, ['#946e5e', '#5e443c', '#86644e'])
  for (const y of [176, 204]) sagLine(c, [0, y], [WIDTH - 1, y + 2], -4, '#5a4038', 2)
  for (let i = 0; i < 20; i++) pebble(c, Math.floor(random() * WIDTH), 140 + Math.floor(random() * 72), 1 + random() * 1.5, '#8a7a7a')
}

/** The wagon: a plank bed on two wheels, carrying four iron cages full of bones with glowing eyes. */
const wagonOfCages = (c, x, bed, random) => {
  shadow(c, x + 110, bed + 40, 110, 6, 0.4)
  for (let i = 0; i < 4; i++) cage(c, x + 10 + i * 50, bed - 54, 44, 54, i)
  planks(c, x, bed, x + 220, bed + 22, '#7a4e2e', 6, random)
  edgeBox(c, x, bed, x + 220, bed + 22, '#3e2616')
  for (const bx of [x + 4, x + 108, x + 212]) fill(c, bx, bed + 1, bx + 3, bed + 21, '#4a3a36')
  c.line([x + 220, bed + 10], [x + 266, bed + 30], 3, material('#6a4628'), SOFT)
  wheel(c, x + 44, bed + 30, 20)
  wheel(c, x + 176, bed + 30, 20)
}

/** One iron cage with skeletons heaped inside, their eyes glowing green between the bars. */
const cage = (c, x, y, w, h, index) => {
  fill(c, x, y, x + w, y + h, '#1e1622')
  ribcage(c, x + 14, y + 26, 18, 20)
  skull(c, x + 14 + (index % 2) * 14, y + 18, 7, { eyes: '#7dffa0' })
  bone(c, [x + 6, y + h - 6], [x + w - 8, y + h - 10], 2)
  if (index % 2) skull(c, x + 32, y + 38, 5, { eyes: '#7dffa0' })
  for (let bx = x; bx <= x + w; bx += 6) c.rect(bx, y, bx + 1, y + h, material('#5a5a66'), SOFT)
  c.rect(x - 1, y - 3, x + w + 1, y + 1, material('#4a4a56'))
  c.rect(x - 1, y + h - 2, x + w + 1, y + h, material('#4a4a56'))
  c.dots([[x + 1, y - 2], [x + 2, y - 2]], '#9a9aa8')
}

/** A gaunt dark horse pulling the wagon: ribs showing, a pale mane and tail, a glinting eye. */
const horse = (c, x, feet) => {
  shadow(c, x + 30, feet, 40, 4, 0.4)
  const coat = material('#3e3446')
  // The tail hangs from the rump, drawn first so the body covers its top.
  c.line([x + 2, feet - 48], [x - 6, feet - 22], 4, material('#b8b0c0'), SOFT)
  c.dots([[x - 7, feet - 20], [x - 5, feet - 19], [x - 8, feet - 23]], '#d8d0e0')
  // Legs: the far pair a shade darker, then the near pair, each with a thigh and a hoof.
  for (const [lx, dark] of [[x + 14, true], [x + 54, true], [x + 6, false], [x + 46, false]]) leg(c, lx, feet, dark ? material('#2e2636') : coat)
  c.ellipse(x + 30, feet - 44, 28, 12, coat)
  c.ellipse(x + 8, feet - 40, 10, 12, coat, SOFT)
  c.ellipse(x + 48, feet - 42, 9, 11, coat, SOFT)
  for (let i = 0; i < 4; i++) sagLine(c, [x + 22 + i * 6, feet - 50], [x + 20 + i * 6, feet - 36], -2, '#2a2232')
  // The neck rises to the head, which points down and forward.
  c.polygon([[x + 42, feet - 50], [x + 52, feet - 72], [x + 60, feet - 80], [x + 67, feet - 72], [x + 60, feet - 48], [x + 54, feet - 36]], coat)
  c.polygon([[x + 59, feet - 81], [x + 67, feet - 79], [x + 82, feet - 60], [x + 80, feet - 55], [x + 74, feet - 55], [x + 64, feet - 62], [x + 59, feet - 68]], coat)
  c.polygon([[x + 59, feet - 80], [x + 60, feet - 88], [x + 64, feet - 80]], coat)
  for (let i = 0; i <= 12; i++) c.dots([[x + 58 - i, feet - 79 + i * 2], [x + 57 - i, feet - 79 + i * 2]], i % 3 ? '#b8b0c0' : '#d8d0e0')
  c.dots([[x + 67, feet - 72], [x + 68, feet - 72]], '#ffb070')
  c.dots([[x + 79, feet - 58]], '#1a141e')
  // Bridle straps and the reins running back to the driver's hands.
  thinLine(c, [x + 62, feet - 76], [x + 74, feet - 58], '#6a4a2a')
  thinLine(c, [x + 76, feet - 58], [x - 20, feet - 68], '#6a4a2a')
  thinLine(c, [x + 40, feet - 50], [x + 54, feet - 40], '#6a4a2a')
}

/** One horse leg: a tapering line from the body down to a dark hoof. */
const leg = (c, x, feet, coat) => {
  c.line([x, feet - 40], [x + 1, feet - 18], 5, coat)
  c.line([x + 1, feet - 18], [x, feet - 4], 3, coat)
  c.rect(x - 2, feet - 4, x + 2, feet, material('#1e1a20'))
}

/** The hooded driver sitting on the wagon's front, holding a lantern on a pole. */
const driver = (c, x, seat) => {
  c.rect(x - 14, seat + 10, x + 10, seat + 14, material('#6a4628'))
  c.polygon([[x - 10, seat - 18], [x + 8, seat - 18], [x + 12, seat + 10], [x - 12, seat + 10]], material('#2e2a3a'))
  c.line([x + 4, seat + 6], [x + 14, seat + 22], 5, material('#2e2a3a'))
  c.ellipse(x, seat - 26, 9, 10, material('#2e2a3a'))
  c.ellipse(x + 3, seat - 24, 5, 6, flat('#120e18'), FLAT)
  c.dots([[x + 5, seat - 25], [x + 7, seat - 25]], '#ffb060')
  c.line([x + 6, seat - 8], [x + 18, seat - 14], 4, material('#2e2a3a'))
  c.line([x + 16, seat + 14], [x + 24, seat - 30], 2, material('#5a3e26'), SOFT)
  thinLine(c, [x + 24, seat - 30], [x + 26, seat - 24], '#3a3236')
  lantern(c, x + 26, seat - 16)
}

/** Little floating music notes: someone is humming. */
const musicNotes = (c, points) => points.forEach(([x, y]) => {
  c.ellipse(x, y, 2, 1.5, flat('#f4dcc8'), FLAT)
  vline(c, x + 2, y - 7, y, '#f4dcc8')
  c.dots([[x + 3, y - 7], [x + 4, y - 6], [x + 4, y - 5]], '#f4dcc8')
})

/** The ruined chapel: half the roof gone to the night sky, moonlight falling on an altar and its reliquary. */
const chapel = (c) => {
  const random = seeded(66)
  sky(c, SKIES.night, 0, 110)
  stars(c, random, 90, 100)
  moon(c, 92, 30, 14)
  chapelWall(c, random)
  brokenRoof(c, random)
  flagstones(c, 160, HEIGHT - 1, 192, '#3e4256', '#2a2c3c', random)
  pillar(c, 50, 160, 60, random)
  pillar(c, 334, 160, 20, random)
  tintPolygon(c, [[60, 0], [150, 0], [250, 200], [140, 200]], '#c8d8ff', 0.18)
  altar(c, 192, 182)
  rubbleHeap(c, random)
  glow(c, 192, 128, 30, 26, '#ffd680', 0.35)
}

/** A pale moon with craters and a soft halo. */
const moon = (c, x, y, r) => {
  glow(c, x, y, r * 3, r * 3, '#9ab0e0', 0.25)
  c.ellipse(x, y, r, r, material('#e8ecf4'), SOFT)
  for (const [dx, dy, cr] of [[-4, -3, 3], [5, 4, 2], [-2, 6, 2], [6, -5, 1.5]]) c.ellipse(x + dx, y + dy, cr, cr, flat('#c4c8d8'), FLAT)
}

/** The chapel's stone wall with a tall arched window, its stained glass half broken out. */
const chapelWall = (c, random) => {
  bricks(c, 170, 20, WIDTH - 1, 160, { base: '#545a70', mortar: '#343848', width: 16, height: 8, random })
  bricks(c, 0, 96, 170, 160, { base: '#545a70', mortar: '#343848', width: 16, height: 8, random })
  for (let x = 0; x < 170; x++) fill(c, x, 96 - Math.round(Math.abs(Math.sin(x / 9)) * 10 + (170 - x) / 8), x, 96, colorAt(c, x, 100))
  stainedWindow(c, 250, 40, random)
  fill(c, 0, 156, WIDTH - 1, 160, '#2e3242')
}

/** A tall pointed window of coloured glass, with some panes broken and dark. */
const stainedWindow = (c, x, y, random) => {
  const colors = ['#b03a4a', '#3a6ab0', '#d8b040', '#4a9a5a', '#7a4ab0']
  fill(c, x - 18, y + 14, x + 18, y + 90, '#2a2c3a')
  c.ellipse(x, y + 14, 18, 16, flat('#2a2c3a'), FLAT)
  for (let py = y; py < y + 88; py += 7) {
    for (let px = x - 16; px < x + 16; px += 7) {
      const inArch = py > y + 12 || ((px + 3 - x) / 16) ** 2 + ((py + 3 - y - 14) / 15) ** 2 <= 1
      if (!inArch || random() < 0.28) continue
      fill(c, px, py, px + 5, py + 5, colors[Math.floor(random() * colors.length)])
      c.dots([[px, py]], '#f0f0ff')
    }
  }
  vline(c, x, y, y + 90, '#2a2c3a')
  edgeBox(c, x - 19, y + 14, x + 19, y + 91, '#6a7088')
}

/** The broken roof: dark rafters jutting out over the hole, and the vault still standing on the right. */
const brokenRoof = (c, random) => {
  c.polygon([[160, 0], [WIDTH, 0], [WIDTH, 26], [180, 30]], material('#2a2c3a'))
  for (const [x0, y0, x1, y1] of [[180, 26, 150, 54], [214, 24, 196, 70], [246, 22, 238, 46], [170, 10, 120, 30]]) {
    c.line([x0, y0], [x1, y1], 5, material('#4a3424'))
    c.dots([[x1, y1], [x1 - 1, y1 + 1]], '#2a1a12')
  }
  for (let i = 0; i < 10; i++) c.dots([[160 + Math.floor(random() * 30), 28 + Math.floor(random() * 50)]], '#6a6e80')
}

/** A stone pillar, broken off at the top in a jagged edge. */
const pillar = (c, x, bottom, brokenAt, random) => {
  c.rect(x - 12, brokenAt + 6, x + 12, bottom, material('#6a7088'))
  for (let y = brokenAt + 18; y < bottom; y += 18) hline(c, x - 11, x + 11, y, '#4a4e62')
  for (let px = x - 12; px <= x + 12; px++) fill(c, px, brokenAt + Math.floor(random() * 8), px, brokenAt + 7, '#6a7088')
  fill(c, x - 16, bottom - 6, x + 16, bottom, '#5a6078')
  vline(c, x - 9, brokenAt + 10, bottom - 8, '#8a90a8')
}

/** The altar: a carved stone block with a red cloth, a golden reliquary on top, and candles. */
const altar = (c, x, base) => {
  shadow(c, x + 6, base, 54, 5, 0.4)
  c.rect(x - 44, base - 40, x + 44, base, material('#7a8098'))
  fill(c, x - 34, base - 32, x + 34, base - 8, '#5e6478')
  c.ellipse(x, base - 20, 8, 8, flat('#4a5064'), FLAT)
  vline(c, x, base - 28, base - 12, '#8a90a8')
  hline(c, x - 8, x + 8, base - 22, '#8a90a8')
  c.polygon([[x - 48, base - 44], [x + 48, base - 44], [x + 44, base - 36], [x - 44, base - 36]], material('#e8e4dc'))
  c.polygon([[x - 16, base - 37], [x + 16, base - 37], [x + 12, base - 14], [x - 12, base - 14]], material('#9a2a34'))
  reliquary(c, x, base - 44)
  for (const cx of [x - 34, x + 34]) candle(c, { x: cx, y: base - 44, height: 10 })
  for (const cx of [x - 34, x + 34]) c.ellipse(cx, base - 58, 2, 3, flat('#ffc860'), FLAT)
}

/** The reliquary: a small golden box with a peaked lid, a red gem and a cross, glinting. */
const reliquary = (c, x, bottom) => {
  c.rect(x - 12, bottom - 16, x + 12, bottom, material('#c8962e'))
  c.polygon([[x - 14, bottom - 16], [x, bottom - 26], [x + 14, bottom - 16]], material('#d8a83a'))
  for (const px of [x - 8, x, x + 8]) vline(c, px, bottom - 14, bottom - 2, '#8a6418')
  c.ellipse(x, bottom - 8, 2.5, 2.5, material('#d8303a'))
  vline(c, x, bottom - 34, bottom - 26, '#f0c850')
  hline(c, x - 3, x + 3, bottom - 31, '#f0c850')
  sparkle(c, x - 11, bottom - 22)
  sparkle(c, x + 15, bottom - 8)
}

/** A little four-pointed twinkle of light. */
const sparkle = (c, x, y) => {
  c.dots([[x, y]], '#ffffff')
  c.dots([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#fff0b0')
  c.dots([[x - 2, y], [x + 2, y], [x, y - 2], [x, y + 2]], '#d8b860')
}

/** Chunks of fallen roof and a broken beam on the floor. */
const rubbleHeap = (c, random) => {
  for (let i = 0; i < 16; i++) {
    const x = 40 + Math.floor(random() * 110)
    const y = 186 + Math.floor(random() * 26)
    c.ellipse(x, y, 3 + random() * 5, 2 + random() * 3, material('#6a7088'))
  }
  c.line([60, 206], [140, 190], 6, material('#4a3424'))
  rubble(c, [[300, 200], [312, 206], [290, 210]])
}

/** The cursed coin: a perfectly clean gold coin on a grassy track, in a ring of dead grass, at dusk. */
const coin = (c) => {
  const random = seeded(77)
  sky(c, SKIES.dusk, 0, 120)
  streak(c, 100, 40, 120, '#6a3160', '#93405f')
  streak(c, 280, 66, 90, '#bb5a5c', '#dc7a5c')
  hills(c, { y: 102, amp: 9, seed: 8, color: '#6a3a64', rim: '#80466a' })
  hills(c, { y: 114, amp: 6, seed: 2, color: '#4e3a4e', rim: '#644a5e' })
  deadTree(c, 316, 116)
  duskField(c, random)
  grassyTrack(c, random)
  deadCircle(c, 192, 170, random)
  cursedCoin(c, 192, 170)
}

/** A bare dead tree on the far hill, its branches black against the sky. */
const deadTree = (c, x, ground) => {
  c.line([x, ground], [x + 2, ground - 26], 3, flat('#2a1e2c'), FLAT)
  for (const [dx, dy, ex, ey] of [[1, -16, -8, -26], [2, -20, 10, -30], [2, -24, 4, -36], [-6, -24, -10, -30]]) thinLine(c, [x + dx, ground + dy], [x + ex, ground + ey], '#2a1e2c')
}

/** The dusky field on both sides of the track: olive grass, darker toward the front. */
const duskField = (c, random) => {
  const bands = ['#6e6440', '#62593a', '#565034', '#4a462e', '#403c28']
  bands.forEach((color, i) => fill(c, 0, 118 + i * 20, WIDTH - 1, 137 + i * 20, color))
  fill(c, 0, 198, WIDTH - 1, HEIGHT - 1, '#36331f')
  speckle(c, 0, 118, WIDTH - 1, HEIGHT - 1, random, 1500, ['#7e7448', '#4e482e', '#8a7e4e'])
  grassTufts(c, 0, 130, WIDTH - 1, HEIGHT - 1, random, 120, '#3e4a26', '#8a8a4a')
}

/** The track: two dirt ruts running away to the horizon, narrowing as they go. */
const grassyTrack = (c, random) => {
  for (const side of [-1, 1]) {
    c.polygon([[192 + side * 6, 118], [192 + side * 10, 118], [192 + side * 150, HEIGHT], [192 + side * 90, HEIGHT]], material('#8a6a4e'), SOFT)
  }
  speckle(c, 90, 140, 300, HEIGHT - 1, random, 300, ['#a8845e', '#6a503a'])
}

/**
 * The circle of dead grass: everything inside a ragged ring is drained to grey-brown (the ruts
 * still show through, just faded), with wilted tufts and a dark edge against the living grass.
 */
const deadCircle = (c, x, y, random) => {
  const ragged = (angle) => 1 + 0.06 * Math.sin(angle * 5) + 0.04 * Math.sin(angle * 11 + 1)
  for (let py = y - 24; py <= y + 24; py++) {
    for (let px = x - 84; px <= x + 84; px++) {
      const angle = Math.atan2((py - y) / 20, (px - x) / 74)
      const d = Math.hypot((px - x) / 74, (py - y) / 20) / ragged(angle)
      if (d <= 1) c.set(px, py, mix(colorAt(c, px, py), d > 0.93 ? '#3a3226' : '#8a8070', d > 0.93 ? 0.6 : 0.62))
    }
  }
  speckle(c, x - 66, y - 15, x + 66, y + 15, random, 260, ['#6a6052', '#a09684', '#5a5046'])
  for (let i = 0; i < 50; i++) {
    const angle = random() * Math.PI * 2
    const r = Math.sqrt(random()) * 0.9
    const wx = Math.round(x + Math.cos(angle) * 70 * r)
    const wy = Math.round(y + Math.sin(angle) * 17 * r)
    c.dots([[wx, wy], [wx + 1, wy - 1], [wx + 2, wy - 1], [wx + 3, wy], [wx - 1, wy - 1], [wx - 2, wy]], random() < 0.5 ? '#5a5046' : '#7a6e5e')
  }
}

/** The coin: bright and clean, with a stamped face, a shine and a twinkle, and a cold aura. */
const cursedCoin = (c, x, y) => {
  shadow(c, x + 2, y + 3, 11, 3, 0.5)
  c.ellipse(x, y, 11, 7, material('#d8a830'))
  c.ellipse(x, y, 8, 5, material('#f0c850'), SOFT)
  c.dots([[x - 1, y - 2], [x, y - 2], [x + 1, y - 1], [x + 1, y], [x, y + 1], [x - 1, y + 1], [x - 2, y]], '#a87a18')
  c.dots([[x - 6, y - 3], [x - 5, y - 4], [x - 4, y - 4]], '#fff4c0')
  sparkle(c, x - 8, y - 9)
  sparkle(c, x + 10, y - 6)
  glow(c, x, y, 34, 14, '#ffe08a', 0.22, 6)
}

/** The smugglers' cove: lanterns at night below the cliffs, crates coming off a boat onto a jetty. */
const cove = (c) => {
  const random = seeded(88)
  sky(c, SKIES.night, 0, 120)
  stars(c, random, 110, 110)
  moon(c, 300, 28, 12)
  sea(c, random)
  rowboat(c, 262, 134)
  boat(c, 214, 158)
  sheerCliff(c, [[0, 0], [70, 0], [96, 40], [104, 90], [124, 132], [140, 170], [150, 216], [0, 216]], random)
  sheerCliff(c, [[384, 10], [330, 30], [310, 70], [300, 116], [282, 150], [276, 216], [384, 216]], random)
  caveMouth(c, 46, 150)
  beachAndJetty(c, random)
  for (const [x, y] of [[80, 190], [98, 194], [86, 176]]) crate(c, x, y, 18, 14, random)
  barrel(c, 120, 196)
  hoodedFigure(c, 150, 200, '#3a3e52', { hold: 'crate' })
  hoodedFigure(c, 190, 194, '#4a3a3a', { hold: 'lantern', height: 54 })
  lanternGlows(c)
}

/** The sea: dark blue bands, ripples, and the moon's reflection broken up on the waves. */
const sea = (c, random) => {
  const bands = ['#16264a', '#14223e', '#111d36', '#0e182e', '#0b1326']
  bands.forEach((color, i) => fill(c, 0, 114 + i * 21, WIDTH - 1, 134 + i * 21, color))
  for (let i = 0; i < 220; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = 116 + Math.floor(random() * 100)
    hline(c, x, x + 2 + Math.floor(random() * 6), y, random() < 0.5 ? '#26406a' : '#1c3058')
  }
  for (let y = 116; y < 200; y += 3) {
    const w = 3 + Math.floor(random() * 8)
    hline(c, 300 - w + Math.floor(random() * 8), 300 + w, y, '#c8d4f0')
  }
}

/** A tall cliff: dark blue rock with ledges, cracks and a moonlit rim on the side facing the sea. */
const sheerCliff = (c, points, random) => {
  c.polygon(points, { base: '#262a40', light: '#323856', shade: '#1a1d30', edge: '#1a1d30' })
  const xs = points.map((p) => p[0])
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const leftCliff = points[0][0] === 0
  for (let i = 0; i < 70; i++) {
    const x = x0 + Math.floor(random() * (x1 - x0))
    const y = Math.floor(random() * HEIGHT)
    const w = 4 + Math.floor(random() * 10)
    if (!insidePolygon(points, x + 0.5, y + 0.5) || !insidePolygon(points, x + w + 0.5, y + 1.5)) continue
    hline(c, x, x + w, y, '#3e4668')
    hline(c, x + 1, x + w + 1, y + 1, '#12141f')
  }
  for (let y = 0; y < HEIGHT; y++) {
    const edgeX = innerEdge(points, y, leftCliff, x0, x1)
    if (edgeX !== null) fill(c, edgeX - (leftCliff ? 2 : 0), y, edgeX + (leftCliff ? 0 : 2), y, y % 5 === 0 ? '#4a5478' : '#5e6a94')
  }
}

/** The x of a cliff's edge on the side facing the middle of the picture, on row y. */
const innerEdge = (points, y, leftCliff, x0, x1) => {
  const xs = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i).filter((x) => insidePolygon(points, x + 0.5, y + 0.5))
  if (!xs.length) return null
  return leftCliff ? Math.max(...xs) : Math.min(...xs)
}

/** A cave in the cliff's foot, glowing faintly from a lantern inside. */
const caveMouth = (c, x, y) => {
  c.ellipse(x, y, 22, 26, flat('#07080e'), FLAT)
  glow(c, x + 4, y + 10, 16, 14, '#ff9a40', 0.4, 3)
}

/** A pale sand beach along the bottom, with a wooden jetty running out to the boat. */
const beachAndJetty = (c, random) => {
  c.polygon([[0, 186], [130, 182], [250, 196], [290, 216], [0, 216]], material('#5a5468'), SOFT)
  speckle(c, 0, 186, 280, HEIGHT - 1, random, 400, ['#6a6478', '#48445a'])
  planks(c, 140, 176, 222, 182, '#5a4030', 3, random)
  for (const px of [146, 176, 206]) fill(c, px, 182, px + 2, 196, '#3a2a20')
  for (let i = 0; i < 6; i++) hline(c, 140 + i * 14, 140 + i * 14 + 10, 197, '#4a6890')
}

/** The smugglers' boat: a dark wooden hull with a furled sail, a lantern hanging from the mast. */
const boat = (c, x, waterline) => {
  c.polygon([[x - 40, waterline - 14], [x + 46, waterline - 16], [x + 36, waterline], [x - 32, waterline]], material('#4a3428'))
  hline(c, x - 40, x + 46, waterline - 15, '#7a5a42')
  hline(c, x - 36, x + 40, waterline - 8, '#2e2018')
  c.line([x + 4, waterline - 16], [x + 4, waterline - 74], 3, material('#5a4030'), SOFT)
  c.line([x - 20, waterline - 64], [x + 30, waterline - 66], 2, material('#5a4030'), SOFT)
  c.polygon([[x - 18, waterline - 64], [x + 28, waterline - 66], [x + 24, waterline - 58], [x - 14, waterline - 58]], material('#9a9080'), SOFT)
  thinLine(c, [x + 4, waterline - 74], [x - 38, waterline - 15], '#3a2e28')
  lantern(c, x + 12, waterline - 44)
  for (let i = 0; i < 5; i++) hline(c, x - 34 + i * 16, x - 28 + i * 16, waterline + 2, '#4a6890')
}

/** A wooden barrel with iron hoops. */
const barrel = (c, x, bottom) => {
  c.ellipse(x, bottom - 9, 8, 10, material('#7a5232'))
  for (const hy of [bottom - 15, bottom - 3]) hline(c, x - 7, x + 7, hy, '#3a3236')
  c.ellipse(x, bottom - 18, 6, 2, material('#5a3a22'), SOFT)
}

/** Warm light around every lantern in the cove. */
const lanternGlows = (c) => {
  for (const [x, y, r] of [[204, 166, 34], [226, 114, 26], [50, 160, 18], [262, 128, 14]]) glow(c, x, y, r, r * 0.8, '#ffb060', 0.3, 6)
}

/** A little rowboat further out, a dark sliver on the water with its own bobbing lantern. */
const rowboat = (c, x, y) => {
  c.polygon([[x - 10, y - 3], [x + 10, y - 3], [x + 7, y], [x - 7, y]], material('#2e2420'), SOFT)
  c.line([x + 2, y - 3], [x + 2, y - 12], 1, flat('#3a2e28'), FLAT)
  lantern(c, x + 2, y - 6)
  hline(c, x - 8, x + 8, y + 2, '#2e4a70')
}

/** The sealed crypt: stairs going down to a stone door with a glowing holy sigil, scratched from inside. */
const crypt = (c) => {
  const random = seeded(99)
  fill(c, 0, 0, WIDTH - 1, HEIGHT - 1, '#120e1a')
  bricks(c, 120, 20, 264, 160, { base: '#3a3248', mortar: '#1c1626', width: 14, height: 8, random })
  stairWalls(c, random)
  sealedDoor(c, 192, 40, random)
  stairs(c, random)
  torch(c, 62, 72)
  torch(c, 322, 72)
  skull(c, 248, 192, 6)
  bone(c, [120, 204], [138, 200], 2)
  cobweb(c, 120, 20, 1)
  cobweb(c, 264, 20, -1)
}

/** The side walls of the stairway, leaning in toward the door as they go away from us. */
const stairWalls = (c, random) => {
  const leftWall = [[0, 0], [120, 20], [120, 160], [0, 216]]
  const rightWall = [[384, 0], [264, 20], [264, 160], [384, 216]]
  for (const wall of [leftWall, rightWall]) {
    c.polygon(wall, flat('#2a2236'), FLAT)
    for (let i = 0; i < 9; i++) {
      const t = i / 9
      const near = wall[0][0] === 0 ? 0 : 384
      const far = wall[1][0]
      thinLine(c, [near + (far - near) * t, wall[0][1] + (20 - wall[0][1]) * t], [near + (far - near) * t, 216 - 56 * t], '#1c1626')
    }
    for (let row = 0; row < 12; row++) {
      const y0 = row * 18
      thinLine(c, [wall[0][0], y0], [wall[1][0], 20 + (y0 / 216) * 140], '#1c1626')
    }
  }
  tintPolygon(c, rightWall, '#000000', 0.25)
}

/** The crypt door: an arched stone slab, a glowing gold sigil, cracks and claw scratches. */
const sealedDoor = (c, x, top, random) => {
  fill(c, x - 40, top + 24, x + 40, 160, '#120e1a')
  c.ellipse(x, top + 24, 40, 26, flat('#120e1a'), FLAT)
  c.rect(x - 34, top + 24, x + 34, 158, material('#5a5468'))
  c.ellipse(x, top + 24, 34, 22, material('#5a5468'))
  fill(c, x - 33, top + 24, x + 33, top + 30, '#5a5468')
  vline(c, x, top + 4, 158, '#2e2a3a')
  for (const [a, b] of [[[x - 20, top + 30], [x - 12, top + 52]], [[x + 18, top + 60], [x + 26, top + 80]]]) thinLine(c, a, b, '#38344a')
  holySigil(c, x, top + 54)
  clawMarks(c, x - 22, 128)
  clawMarks(c, x + 10, 136)
  speckle(c, x - 30, 150, x + 30, 160, random, 40, ['#8a8498'])
}

/** The holy sigil: a gold sun ring with a cross inside, glowing. */
const holySigil = (c, x, y) => {
  glow(c, x, y, 40, 40, '#ffd060', 0.4)
  for (let i = 0; i < 360; i += 2) {
    const angle = (i / 360) * Math.PI * 2
    c.set(Math.round(x + Math.cos(angle) * 14), Math.round(y + Math.sin(angle) * 14), '#ffd860')
    c.set(Math.round(x + Math.cos(angle) * 13), Math.round(y + Math.sin(angle) * 13), '#c89a30')
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2
    thinLine(c, [x + Math.cos(angle) * 16, y + Math.sin(angle) * 16], [x + Math.cos(angle) * 21, y + Math.sin(angle) * 21], '#ffd860')
  }
  c.line([x, y - 10], [x, y + 10], 3, flat('#fff0b0'), FLAT)
  c.line([x - 7, y - 3], [x + 7, y - 3], 3, flat('#fff0b0'), FLAT)
}

/** Three scratch lines dug into the door from the other side. */
const clawMarks = (c, x, y) => {
  for (let i = 0; i < 3; i++) {
    thinLine(c, [x + i * 4, y], [x + i * 4 + 6, y + 14], '#2a2638')
    thinLine(c, [x + i * 4 + 1, y], [x + i * 4 + 7, y + 14], '#8a849a')
  }
}

/** The stairs leading down: each step a light tread and a dark riser, wider toward us. */
const stairs = (c, random) => {
  for (let i = 0; i < 8; i++) {
    const y = 160 + i * 7
    const half = 72 + i * 15
    fill(c, 192 - half, y, 192 + half, y + 2, '#6a6278')
    fill(c, 192 - half, y + 3, 192 + half, y + 6, '#3a3248')
    speckle(c, 192 - half, y, 192 + half, y + 6, random, 30, ['#4e465e', '#7a7288'])
  }
}

/** A torch in an iron holder on the wall, with a flickering flame and a warm glow. */
const torch = (c, x, y) => {
  c.rect(x - 2, y, x + 2, y + 18, material('#5a3e26'))
  fill(c, x - 4, y - 1, x + 4, y + 1, '#3a3236')
  c.ellipse(x, y - 6, 5, 7, flat('#e86a2a'), FLAT)
  c.ellipse(x, y - 5, 3, 5, flat('#ffb040'), FLAT)
  c.ellipse(x, y - 4, 1.5, 3, flat('#fff0a0'), FLAT)
  glow(c, x, y, 50, 46, '#ff9040', 0.26, 6)
}

/** The deserter: a skeleton in a broken helmet hiding behind a hay cart, empty hands up, jaw clacking. */
const deserter = (c) => {
  const random = seeded(111)
  sky(c, SKIES.dusk, 0, 126)
  streak(c, 120, 36, 120, '#6a3160', '#93405f')
  streak(c, 300, 60, 70, '#bb5a5c', '#dc7a5c')
  hills(c, { y: 104, amp: 9, seed: 4, color: '#6a3a64', rim: '#80466a' })
  hills(c, { y: 118, amp: 5, seed: 11, color: '#584054', rim: '#6e4e62' })
  haystacks(c, [[40, 124], [86, 126], [354, 122]])
  duskRoad(c, random)
  fence(c, random)
  skeletonDeserter(c, 150, 162)
  hayCart(c, 118, 150, random)
  pitchfork(c, 340, 196)
}

/** Round haystacks far off in the fields. */
const haystacks = (c, points) => points.forEach(([x, y]) => {
  c.ellipse(x, y, 12, 9, material('#b8904a'), SOFT)
  fill(c, x - 12, y, x + 12, y + 2, '#6a4e34')
})

/** A wooden fence along the far side of the road. */
const fence = (c, random) => {
  for (let x = 4; x < WIDTH; x += 22) c.rect(x, 120 - Math.floor(random() * 2), x + 2, 136, material('#6a4a34'), SOFT)
  for (const y of [124, 130]) hline(c, 0, WIDTH - 1, y, '#5a3e2a')
}

/**
 * The deserter: skull in a dented, cracked helmet, jaw dropped open, both bony hands up beside
 * its head, ribs showing. Its legs are hidden behind the cart, which is drawn after it.
 */
const skeletonDeserter = (c, x, waist) => {
  ribcage(c, x, waist - 30, 18, 24)
  c.ellipse(x, waist - 2, 8, 4, material(BONE), SOFT)
  for (const side of [-1, 1]) {
    c.line([x + side * 7, waist - 28], [x + side * 15, waist - 16], 2, material(BONE), SOFT)
    c.line([x + side * 15, waist - 16], [x + side * 18, waist - 40], 2, material(BONE), SOFT)
    boneHand(c, x + side * 18, waist - 42)
  }
  skull(c, x, waist - 42, 8, { open: 3 })
  brokenHelmet(c, x, waist - 46)
  c.dots([[x + 10, waist - 36], [x + 12, waist - 35], [x + 11, waist - 32], [x + 13, waist - 31]], '#f4dcc8')
  c.dots([[x - 10, waist - 36], [x - 12, waist - 35], [x - 11, waist - 32], [x - 13, waist - 31]], '#f4dcc8')
}

/** A dented iron helmet sitting crooked, a chunk missing and a crack running down it. */
const brokenHelmet = (c, x, y) => {
  c.polygon([[x - 11, y + 2], [x - 9, y - 7], [x - 2, y - 11], [x + 6, y - 10], [x + 11, y - 3], [x + 10, y + 3]], material('#7a7a88'))
  // The broken-off chunk on the right shows the bare skull underneath, with a jagged edge.
  c.polygon([[x + 4, y - 10], [x + 8, y - 9], [x + 11, y - 3], [x + 7, y - 4], [x + 6, y - 7]], material(BONE), SOFT)
  thinLine(c, [x + 4, y - 10], [x + 6, y - 7], '#3a3a46')
  thinLine(c, [x + 6, y - 7], [x + 7, y - 4], '#3a3a46')
  thinLine(c, [x - 2, y - 10], [x + 1, y - 4], '#3a3a46')
  thinLine(c, [x + 1, y - 4], [x - 1, y + 1], '#3a3a46')
  hline(c, x - 12, x + 11, y + 2, '#4a4a56')
  c.dots([[x - 7, y - 6], [x - 6, y - 7]], '#c8c8d4')
}

/** The hay cart: a plank cart on big wheels, piled high with straw, loose stalks sticking out. */
const hayCart = (c, x, bed, random) => {
  shadow(c, x + 90, bed + 46, 100, 6, 0.4)
  const [hx, hy, rx, ry] = [x + 134, bed - 6, 72, 34]
  c.ellipse(hx, hy, rx, ry, material('#d8b050'))
  for (let i = 0; i < 160; i++) {
    const sx = hx - rx + Math.floor(random() * rx * 2)
    const sy = hy - ry + Math.floor(random() * ry)
    if (((sx - hx) / rx) ** 2 + ((sy - hy) / ry) ** 2 < 0.9) thinLine(c, [sx, sy], [sx + 3 - Math.floor(random() * 6), sy + 3], random() < 0.5 ? '#f0d070' : '#a88430')
  }
  for (let i = 0; i < 14; i++) {
    const angle = Math.PI + (i / 13) * Math.PI
    const sx = hx + Math.cos(angle) * rx
    const sy = hy + Math.sin(angle) * ry
    thinLine(c, [sx, sy], [sx + Math.cos(angle) * 5, sy + Math.sin(angle) * 5], '#e8c860')
  }
  planks(c, x, bed - 6, x + 212, bed + 22, '#7a5030', 7, random)
  edgeBox(c, x, bed - 6, x + 212, bed + 22, '#3e2616')
  for (const px of [x + 2, x + 70, x + 140, x + 208]) fill(c, px, bed - 6, px + 2, bed + 22, '#4e321c')
  wheel(c, x + 44, bed + 28, 20)
  wheel(c, x + 170, bed + 28, 20)
  for (let i = 0; i < 12; i++) {
    const sx = x + Math.floor(random() * 200) - 10
    thinLine(c, [sx, bed + 48 + Math.floor(random() * 10)], [sx + 4, bed + 46 + Math.floor(random() * 10)], '#d8b050')
  }
}

/** A pitchfork stuck in the ground. */
const pitchfork = (c, x, ground) => {
  c.line([x, ground], [x + 8, ground - 60], 2, material('#8a6038'), SOFT)
  for (const dx of [-4, 0, 4]) thinLine(c, [x + 8 + dx, ground - 60], [x + 9 + dx, ground - 72], '#8a8a96')
  hline(c, x + 3, x + 14, ground - 60, '#8a8a96')
}

/** Every scene in this group, by the image name in events.json. */
export const SCENES = {
  beggar,
  bell,
  bridge,
  candle_circle: candleCircle,
  caravan,
  chapel,
  coin,
  cove,
  crypt,
  deserter,
}
