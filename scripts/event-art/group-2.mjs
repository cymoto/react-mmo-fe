/**
 * Quest event pictures, group 2: ferry, fog, forge, frost_altar, frozen_lake, ghost_ship,
 * gravedigger, hedge_witch, herald, hermit.
 *
 * Each scene is a function that paints one 384 x 216 picture onto a Canvas (scripts/pixel-canvas.mjs).
 * The runner, scripts/draw-event-art.mjs, saves it as public/art/events/<name>.png.
 *
 * How a scene is built, back to front (like painting on glass, later layers cover earlier ones):
 *   1. the sky: colour bands that blend into each other with a checker-like "dither" pattern,
 *   2. far hills and mountains, then nearer ones (darker and more detailed the closer they are),
 *   3. the ground, with little dashes and dots for texture,
 *   4. the main things in the scene (a boat, a smithy, an altar) and the people,
 *   5. light and air on top: glows around lanterns and crystals, fog, a dark vignette.
 * Light always comes from the top left, so the left side of things is lighter.
 *
 * The helpers in the first half of this file are shared by the scenes below them.
 */
import { material, tint } from '../pixel-canvas.mjs'
import { HEIGHT, WIDTH } from './pieces.mjs'

// ---------------------------------------------------------------------------
// Random numbers and colours
// ---------------------------------------------------------------------------

/**
 * A seeded random number maker: the same seed always gives the same numbers, so the
 * pictures come out identical every time the script runs (handy, since they're committed).
 */
const seeded = (seed) => {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A colour's red, green and blue numbers (0 to 255). */
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** Two colours mixed: amount 0 is all `a`, 1 is all `b`. */
const mix = (a, b, amount) => {
  const ca = channels(a)
  const cb = channels(b)
  return `#${ca.map((v, i) => Math.round(v + (cb[i] - v) * amount).toString(16).padStart(2, '0')).join('')}`
}

/** A material with one colour everywhere (no light side, no edge line), for flat fills. */
const solid = (hex) => ({ base: hex, light: hex, shade: hex, edge: hex })

/** A shaded material whose edge line is only a little darker (softer than material()'s). */
const soft = (hex) => ({ ...material(hex), edge: tint(hex, -0.38) })

/** Drawing options for a flat fill with no edge line. */
const FLAT = { edge: false, flat: true }

// ---------------------------------------------------------------------------
// Pixel helpers
// ---------------------------------------------------------------------------

/** Sets one pixel, rounding the position to whole pixels first (the canvas wants whole numbers). */
const put = (c, x, y, color) => c.set(Math.round(x), Math.round(y), color)

/** A few pixels of one colour, positions rounded to whole pixels. */
const dots = (c, points, color) => points.forEach(([x, y]) => put(c, x, y, color))

/** The colour already at a pixel (null when nothing is there yet or it's off the canvas). */
const pixelAt = (c, x, y) => c.pixels[y]?.[x] ?? null

/** Mixes a colour into whatever is already at a pixel (amount 0 to 1). */
const blendPixel = (c, x, y, color, amount) => {
  const old = pixelAt(c, x, y)
  put(c, x, y, old ? mix(old, color, Math.min(1, amount)) : color)
}

/**
 * The 4 x 4 "Bayer" pattern used for dithering: to show a colour that's 30% of the way between
 * two palette colours, 30% of the pixels (spread evenly by this pattern) take the second colour.
 */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]

/** True when the pixel at (x, y) should take the "next" colour for a blend of `amount` (0 to 1). */
const ditherOn = (x, y, amount) => amount > (BAYER[y & 3][x & 3] + 0.5) / 16

/**
 * Rounds a blend amount to quarter steps, dithering between them, so soft light and fog come out
 * as a few clean pixel-art bands instead of a smooth photo-like blur.
 */
const steppedAmount = (x, y, amount) => {
  const steps = amount * 4
  const whole = Math.floor(steps)
  return (whole + (ditherOn(x, y, steps - whole) ? 1 : 0)) / 4
}

/** Rounds a light's strength to eighth steps, dithering between them, so a glow comes out as soft rings of light. */
const ringAmount = (x, y, amount) => {
  const steps = amount * 8
  const whole = Math.floor(steps)
  return (whole + (ditherOn(x, y, steps - whole) ? 1 : 0)) / 8
}

/** A one-pixel line from one point to another (Bresenham's line method: step pixel by pixel). */
const stroke = (c, [x0, y0], [x1, y1], color) => {
  let x = Math.round(x0)
  let y = Math.round(y0)
  const xEnd = Math.round(x1)
  const yEnd = Math.round(y1)
  const dx = Math.abs(xEnd - x)
  const dy = -Math.abs(yEnd - y)
  const stepX = x < xEnd ? 1 : -1
  const stepY = y < yEnd ? 1 : -1
  let error = dx + dy
  for (;;) {
    put(c, x, y, color)
    if (x === xEnd && y === yEnd) break
    const twice = 2 * error
    if (twice >= dy) {
      error += dy
      x += stepX
    }
    if (twice <= dx) {
      error += dx
      y += stepY
    }
  }
}

/** One-pixel lines joining a list of points (a crack, a rope, a fold in cloth). */
const polyline = (c, points, color) => points.slice(1).forEach((point, i) => stroke(c, points[i], point, color))

/** A flat-coloured polygon with no edge line. */
const fillPoly = (c, points, hex) => c.polygon(points, solid(hex), FLAT)

/** A flat-coloured ellipse with no edge line. */
const fillEllipse = (c, cx, cy, rx, ry, hex) => c.ellipse(cx, cy, rx, ry, solid(hex), FLAT)

/** A flat-coloured rectangle (corners included) with no edge line. */
const fillRect = (c, x0, y0, x1, y1, hex) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(c, x, y, hex)
}

// ---------------------------------------------------------------------------
// Sky, light and air
// ---------------------------------------------------------------------------

/**
 * Colour bands from y0 down to y1 (top colour first). Each band stays solid for most of its
 * height and dithers into the next one near its bottom, the classic pixel-art sky.
 */
const gradient = (c, y0, y1, stops, { x0 = 0, x1 = WIDTH - 1, solidPart = 0.55 } = {}) => {
  for (let y = y0; y <= y1; y++) {
    const along = ((y - y0) / Math.max(1, y1 - y0)) * (stops.length - 1)
    const band = Math.min(Math.floor(along), stops.length - 2)
    const into = along - band
    const blend = into < solidPart ? 0 : (into - solidPart) / (1 - solidPart)
    for (let x = x0; x <= x1; x++) put(c, x, y, ditherOn(x, y, blend) ? stops[band + 1] : stops[band])
  }
}

/** Stars: single dots, with a few bright ones shaped like a little plus sign. */
const stars = (c, random, count, yMax, { dim = '#7d88b0', bright = '#eef2ff' } = {}) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = Math.floor(random() * yMax)
    if (random() < 0.12) {
      dots(c, [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], dim)
      put(c, x, y, bright)
    } else {
      put(c, x, y, random() < 0.4 ? bright : dim)
    }
  }
}

/**
 * Soft light around a point (a lantern, a crystal, the sun): pixels near the centre are mixed
 * strongly toward the light's colour, fading out to nothing at the radius.
 */
const glow = (c, cx, cy, radius, color, strength = 0.6) => {
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      const distance = Math.hypot(x - cx, y - cy)
      if (distance >= radius) continue
      const amount = ringAmount(x, y, strength * (1 - distance / radius) ** 2)
      if (amount > 0) blendPixel(c, x, y, color, amount)
    }
  }
}

/**
 * Mixes a colour over a box, by a different amount at each pixel (fog, ice over a body,
 * the dark corners of a vignette). `amountAt(x, y)` gives 0 (none) to 1 (all).
 */
const haze = (c, x0, y0, x1, y1, color, amountAt) => {
  for (let y = Math.max(0, y0); y <= Math.min(HEIGHT - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(WIDTH - 1, x1); x++) {
      const amount = steppedAmount(x, y, Math.max(0, Math.min(1, amountAt(x, y))))
      if (amount > 0) blendPixel(c, x, y, color, amount)
    }
  }
}

/** Darkens the edges and corners of the whole picture, which pulls the eye to the middle. */
const vignette = (c, color, strength) => {
  haze(c, 0, 0, WIDTH - 1, HEIGHT - 1, color, (x, y) => {
    const dx = (x - WIDTH / 2) / (WIDTH / 2)
    const dy = (y - HEIGHT / 2) / (HEIGHT / 2)
    return strength * Math.max(0, Math.hypot(dx, dy) - 0.7) * 1.6
  })
}

/** A round moon with a few darker "seas" on it and a faint halo of light around it. */
const moon = (c, cx, cy, radius, { light = '#e8eef8', dark = '#b9c4d8', halo = '#8ea2c8' } = {}) => {
  glow(c, cx, cy, radius * 3.2, halo, 0.35)
  c.ellipse(cx, cy, radius, radius, { base: light, light: '#fbfcff', shade: dark, edge: dark })
  fillEllipse(c, cx + radius * 0.25, cy + radius * 0.15, radius * 0.3, radius * 0.22, dark)
  fillEllipse(c, cx - radius * 0.35, cy + radius * 0.4, radius * 0.18, radius * 0.14, dark)
}

/** A long thin cloud lying across the sky, lit on its underside (as at sunset) or its top. */
const cloudStreak = (c, cx, cy, length, thickness, color, litColor, litBelow = true) => {
  fillEllipse(c, cx, cy, length, thickness, color)
  const litY = litBelow ? cy + thickness * 0.5 : cy - thickness * 0.5
  fillEllipse(c, cx + (litBelow ? 0 : -length * 0.1), litY, length * 0.8, Math.max(1, thickness * 0.4), litColor)
}

/** A puffy daytime cloud: a few round puffs on a flat base, lit from the top left. */
const puffyCloud = (c, cx, cy, size, { light = '#ffffff', base = '#e6eef4', shade = '#bfcfdc' } = {}) => {
  const puffs = [[-1.1, 0.2, 0.55], [-0.4, -0.25, 0.75], [0.45, -0.1, 0.65], [1.1, 0.25, 0.5]]
  puffs.forEach(([dx, dy, r]) => c.ellipse(cx + dx * size, cy + dy * size, r * size, r * size * 0.8, { base, light, shade, edge: shade }))
  fillRect(c, Math.round(cx - size * 1.5), Math.round(cy + size * 0.35), Math.round(cx + size * 1.5), Math.round(cy + size * 0.55), shade)
}

// ---------------------------------------------------------------------------
// Land
// ---------------------------------------------------------------------------

/**
 * A wavy line of hills from the top line down to `bottom`, filled with one colour. The wave is a
 * few sine waves added together, so it looks natural. Slopes facing the light (left) get a light rim.
 * Returns the hill's height at each x, so a scene can stand things on it.
 */
const hills = (c, { top, amp, seed, color, rim, bottom = HEIGHT - 1, roughness = 1 }) => {
  const random = seeded(seed)
  const waves = [0, 1, 2, 3].map((k) => ({ freq: (0.01 + random() * 0.012) * (k + 1) * roughness, phase: random() * 6.28, weight: 1 / (k + 1) }))
  const heightAt = (x) => top - amp * waves.reduce((sum, w) => sum + Math.sin(x * w.freq + w.phase) * w.weight, 0)
  for (let x = 0; x < WIDTH; x++) {
    const h = Math.round(heightAt(x))
    for (let y = h; y <= bottom; y++) put(c, x, y, color)
    if (rim && heightAt(x + 1) < heightAt(x - 1)) dots(c, [[x, h], [x, h + 1]], rim)
  }
  return heightAt
}

/**
 * A mountain peak: a left face in the light and a right face in shadow, with ragged sides
 * and, if given, a snowcap whose lower edge is jagged.
 */
const peak = (c, { x, top, base, halfWidth, lit, dark, snow, snowShade, seed }) => {
  const random = seeded(seed)
  const side = (from, to, steps) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      const jitter = i === 0 || i === steps ? 0 : (random() - 0.5) * halfWidth * 0.12
      return [from[0] + (to[0] - from[0]) * t + jitter, from[1] + (to[1] - from[1]) * t]
    })
  const leftFoot = [x - halfWidth, base]
  const rightFoot = [x + halfWidth, base]
  const ridgeFoot = [x + halfWidth * 0.12, base]
  fillPoly(c, [...side(leftFoot, [x, top], 6), ridgeFoot], lit)
  fillPoly(c, [[x, top], ...side([x, top], rightFoot, 6), ridgeFoot], dark)
  // Gullies running down the sunlit face, and a few on the shaded one.
  ;[0.25, 0.45, 0.65].forEach((t, k) => {
    const start = [x - halfWidth * t * 0.9, top + (base - top) * t]
    polyline(c, [start, [start[0] + 4 + k, start[1] + 10], [start[0] + 2, base]], tint(lit, -0.12))
    const shaded = [x + halfWidth * t * 0.5, top + (base - top) * t * 0.8]
    stroke(c, shaded, [shaded[0] + 6, base], tint(dark, -0.15))
  })
  if (!snow) return
  const snowLine = top + (base - top) * 0.28
  const across = halfWidth * 0.28
  const jag = Array.from({ length: 7 }, (_, i) => [x - across + (2 * across * i) / 6, snowLine + (i % 2 === 0 ? 0 : -5 - random() * 4)])
  const snowPoints = [[x, top], ...[...jag].reverse()]
  fillPoly(c, snowPoints, snow)
  fillPoly(c, [[x, top], [x + across, snowLine], ...[...jag].reverse().filter(([px]) => px >= x)], snowShade)
}

/** Short horizontal dashes scattered over a box: grass, mud, sand or stone texture. */
const speckle = (c, random, x0, y0, x1, y1, colors, count, maxLength = 3) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(x0 + random() * (x1 - x0))
    const y = Math.floor(y0 + random() * (y1 - y0))
    const length = 1 + Math.floor(random() * maxLength)
    const color = colors[Math.floor(random() * colors.length)]
    for (let k = 0; k < length; k++) put(c, x + k, y, color)
  }
}

/** A tuft of grass: a few blades fanning out from one spot, the left ones lighter. */
const tuft = (c, x, y, height, dark, light) => {
  ;[-2, -1, 0, 1, 2].forEach((lean, i) => stroke(c, [x + i - 2, y], [x + i - 2 + lean, y - height + Math.abs(lean)], i < 2 ? light : dark))
}

/** A reed or cattail: a thin stem with a fat brown head. */
const reed = (c, x, y, height, stem, head) => {
  stroke(c, [x, y], [x + 1, y - height], stem)
  if (head) fillRect(c, x, y - height + 2, x + 1, y - height + 6, head)
}

/** A bare, dead tree: a trunk that keeps splitting into thinner, shorter branches. */
const deadTree = (c, random, x, y, length, angle, width, color, depth = 0) => {
  const x2 = x + Math.cos(angle) * length
  const y2 = y + Math.sin(angle) * length
  if (width >= 2) c.line([x, y], [x2, y2], width, solid(color), FLAT)
  else stroke(c, [x, y], [x2, y2], color)
  if (depth >= 5 || length < 4) return
  ;[-1, 1].forEach((turn) => {
    const spread = 0.3 + random() * 0.55
    deadTree(c, random, x2, y2, length * (0.58 + random() * 0.22), angle + turn * spread, Math.max(1, width * 0.62), color, depth + 1)
  })
}

/** A pine tree: stacked triangle tiers, darker on the right, on a short trunk. */
const pine = (c, x, base, height, width, dark, lit) => {
  fillRect(c, Math.round(x - 1), Math.round(base - height * 0.15), Math.round(x + 1), Math.round(base), tint(dark, -0.3))
  const tiers = 4
  for (let i = 0; i < tiers; i++) {
    const tierBottom = base - height * 0.12 - (height * 0.88 * i) / tiers
    const tierTop = tierBottom - height * 0.42
    const half = (width / 2) * (1 - i / (tiers + 1))
    fillPoly(c, [[x - half, tierBottom], [x, tierTop], [x + half, tierBottom]], dark)
    if (lit) fillPoly(c, [[x - half, tierBottom], [x, tierTop], [x - half * 0.15, tierBottom - 1]], lit)
  }
}

/** A round leafy tree: a trunk and a cluster of leaf puffs lit from the top left. */
const leafyTree = (c, random, x, base, size, leaf, trunk) => {
  c.line([x, base], [x + 1, base - size * 0.9], Math.max(2, size * 0.18), soft(trunk))
  const puffs = 6
  for (let i = 0; i < puffs; i++) {
    const angle = (i / puffs) * Math.PI * 2
    const px = x + Math.cos(angle) * size * 0.45 + (random() - 0.5) * 3
    const py = base - size * 1.1 + Math.sin(angle) * size * 0.32
    c.ellipse(px, py, size * 0.42, size * 0.36, soft(leaf))
  }
  c.ellipse(x - size * 0.1, base - size * 1.2, size * 0.45, size * 0.38, soft(leaf))
}

// ---------------------------------------------------------------------------
// Water
// ---------------------------------------------------------------------------

/** Little horizontal ripple marks on water: some lighter (catching light), some darker. */
const ripples = (c, random, x0, y0, x1, y1, light, dark, count) => {
  for (let i = 0; i < count; i++) {
    const y = Math.floor(y0 + random() * (y1 - y0))
    const near = (y - y0) / Math.max(1, y1 - y0)
    const length = 2 + Math.floor(random() * (3 + near * 8))
    const x = Math.floor(x0 + random() * (x1 - x0))
    const color = random() < 0.5 ? light : dark
    for (let k = 0; k < length; k++) put(c, x + k, y, color)
  }
}

/** The shining path a low sun or the moon leaves on water: broken dashes under it, wider nearer us. */
const lightPath = (c, random, cx, y0, y1, halfWidth, colors) => {
  for (let y = y0; y <= y1; y += 2) {
    const width = halfWidth * (0.5 + (0.5 * (y - y0)) / Math.max(1, y1 - y0))
    let x = cx - width
    while (x < cx + width) {
      const length = 2 + Math.floor(random() * 7)
      if (random() < 0.6) {
        const color = colors[Math.floor(random() * colors.length)]
        for (let k = 0; k < length; k++) put(c, Math.round(x + k), y, color)
      }
      x += length + 1 + random() * 4
    }
  }
}

// ---------------------------------------------------------------------------
// People and bones
// ---------------------------------------------------------------------------

/** Skin and bone colours used by several scenes. */
const SKIN_OLD = '#d2b096'
const BONE = '#ddd6bf'

/**
 * A face seen from the front: an oval head with eyes, a nose shadow and a mouth line.
 * Returns the head's centre so a hat, hood or beard can be fitted around it.
 */
const face = (c, cx, cy, { rx = 6, ry = 7, skin = SKIN_OLD, eye = '#2a1c18', eyeGap = 2.5, wrinkles = false } = {}) => {
  c.ellipse(cx, cy, rx, ry, soft(skin))
  const eyeY = Math.round(cy - ry * 0.05)
  const left = Math.round(cx - eyeGap)
  const right = Math.round(cx + eyeGap)
  dots(c, [[left, eyeY], [right, eyeY]], eye)
  dots(c, [[left, eyeY - 2], [left + 1, eyeY - 2], [right, eyeY - 2], [right - 1, eyeY - 2]], tint(skin, -0.3))
  dots(c, [[Math.round(cx), eyeY + 2], [Math.round(cx) + 1, eyeY + 3]], tint(skin, -0.22))
  stroke(c, [cx - 1, Math.round(cy + ry * 0.5)], [cx + 1, Math.round(cy + ry * 0.5)], tint(skin, -0.38))
  if (wrinkles) dots(c, [[left - 2, eyeY + 1], [right + 2, eyeY + 1], [left - 1, eyeY + 4], [right + 2, eyeY + 4]], tint(skin, -0.2))
  return { cx, cy }
}

/** Darker lines running down a robe or coat, so the cloth reads as hanging in folds. */
const folds = (c, lines, color) => lines.forEach(([from, to]) => stroke(c, from, to, color))

/** A skull from the front: a round dome, deep eye holes, a nose hole and a jaw with teeth. */
const skull = (c, cx, cy, r, { bone = BONE, socket = '#1a1620', eyeGlow } = {}) => {
  c.ellipse(cx, cy, r, r * 0.95, soft(bone))
  c.ellipse(cx, cy + r * 0.85, r * 0.62, r * 0.4, soft(bone))
  const eyeY = cy + r * 0.12
  ;[-1, 1].forEach((side) => fillEllipse(c, cx + side * r * 0.4, eyeY, r * 0.28, r * 0.3, socket))
  dots(c, [[Math.round(cx), Math.round(cy + r * 0.5)], [Math.round(cx) - 1, Math.round(cy + r * 0.55)]], socket)
  for (let x = Math.round(cx - r * 0.45); x <= cx + r * 0.45; x += 2) put(c, x, Math.round(cy + r * 0.92), tint(bone, -0.4))
  if (eyeGlow) [-1, 1].forEach((side) => put(c, Math.round(cx + side * r * 0.4), Math.round(eyeY), eyeGlow))
}

/** A ribcage: curved rib pairs coming off a spine. */
const ribcage = (c, cx, top, ribs, width, bone = BONE) => {
  stroke(c, [cx, top], [cx, top + ribs * 4 + 4], tint(bone, -0.15))
  for (let i = 0; i < ribs; i++) {
    const y = top + 2 + i * 4
    const w = width * (1 - i * 0.08)
    polyline(c, [[cx - 1, y], [cx - w * 0.6, y - 1], [cx - w, y + 2]], bone)
    polyline(c, [[cx + 1, y], [cx + w * 0.6, y - 1], [cx + w, y + 2]], tint(bone, -0.2))
  }
}

/** A hanging lantern: a little iron frame with warm light inside, and its glow around it. */
const lantern = (c, x, y, { glowRadius = 34, strength = 0.55, light = '#ffd46e' } = {}) => {
  glow(c, x, y + 4, glowRadius, light, strength)
  fillRect(c, x - 3, y - 1, x + 3, y, '#2b2420')
  fillRect(c, x - 3, y + 1, x + 3, y + 8, '#3a2e24')
  fillRect(c, x - 2, y + 2, x + 2, y + 7, light)
  dots(c, [[x - 1, y + 3], [x - 1, y + 4]], '#fff4cc')
  fillRect(c, x - 3, y + 9, x + 3, y + 9, '#2b2420')
  dots(c, [[x, y - 2], [x, y - 3]], '#2b2420')
}

/** Little flames: a few tongue shapes, red outside, orange, then a yellow-white heart. */
const flames = (c, x, base, width, height, random) => {
  const tongues = 5
  const layer = (scale, color) => {
    for (let i = 0; i < tongues; i++) {
      const tx = x - width / 2 + ((i + 0.5) * width) / tongues
      const h = height * scale * (0.55 + random() * 0.45) * (1 - Math.abs(i - 2) * 0.15)
      const w = (width / tongues) * 0.9 * scale + 1
      fillPoly(c, [[tx - w, base], [tx - w * 0.3, base - h * 0.6], [tx + (random() - 0.5) * 3, base - h], [tx + w * 0.4, base - h * 0.5], [tx + w, base]], color)
    }
  }
  layer(1, '#d8452a')
  layer(0.75, '#f7882f')
  layer(0.45, '#ffd256')
  layer(0.2, '#fff6d0')
}

// ===========================================================================
// The scenes
// ===========================================================================

/**
 * ferry: "A grey river blocks the road. An old ferryman wants a silver piece from each of you
 * before he will cast off." Dusk: a low sun over far hills, a wide grey river, a flat ferry boat
 * with a lantern at the bow and a hooded old ferryman holding out his hand, on a muddy near bank.
 */
const ferry = (c) => {
  const random = seeded(101)
  gradient(c, 0, 106, ['#272a4c', '#433862', '#6e4870', '#a85a6e', '#dc7d66', '#f3a86e', '#f9c886'])
  cloudStreak(c, 90, 30, 60, 3, '#5a4068', '#9a5a72')
  cloudStreak(c, 300, 46, 70, 3, '#7a4c6c', '#c46c6c')
  cloudStreak(c, 170, 60, 50, 2, '#9a586c', '#e08870')
  // The sun sinking behind the far hills.
  glow(c, 262, 100, 90, '#ffd08a', 0.55)
  c.ellipse(262, 100, 15, 15, { base: '#ffe7a8', light: '#fff6d6', shade: '#ffd486', edge: '#ffd486' })
  hills(c, { top: 101, amp: 6, seed: 3, color: '#81587a', rim: '#a06a82', bottom: 118 })
  hills(c, { top: 109, amp: 3, seed: 7, color: '#553a5a', bottom: 118, roughness: 4 })
  fillRect(c, 0, 115, WIDTH - 1, 117, '#6a4a5a')
  // The river, grey, catching the sunset.
  gradient(c, 118, 190, ['#767389', '#626478', '#525769', '#43495a'], { solidPart: 0.45 })
  lightPath(c, random, 262, 119, 176, 24, ['#f2b07a', '#ffd9a0', '#d58a72'])
  ripples(c, random, 0, 120, WIDTH, 182, '#8e8ea4', '#3b4152', 260)
  // The muddy near bank, a small jetty and reeds.
  fillPoly(c, [[0, 182], [70, 178], [150, 184], [240, 181], [320, 186], [384, 180], [384, 216], [0, 216]], '#4a382c')
  fillPoly(c, [[0, 182], [70, 178], [150, 184], [240, 181], [320, 186], [384, 180], [384, 184], [320, 189], [240, 184], [150, 187], [70, 181], [0, 185]], '#64503e')
  speckle(c, random, 0, 188, WIDTH, 215, ['#3a2b22', '#5a4636', '#6a5442'], 420)
  ;[22, 52].forEach((x) => c.rect(x, 160, x + 4, 200, soft('#5a3c28')))
  c.rect(0, 166, 64, 170, soft('#7a5434'))
  ;[[300, 4], [320, 5], [338, 3], [352, 6], [366, 4], [92, 3], [104, 5], [116, 3]].forEach(([x, n], i) => {
    for (let k = 0; k < n; k++) reed(c, x + k * 3, 190 + (k % 2) * 3, 18 + ((k * 7 + i) % 9), k % 2 ? '#5c6a3a' : '#728048', k % 3 === 0 ? '#5a3a22' : null)
  })
  drawFerryBoat(c, random)
  drawFerryman(c)
}

/** The ferry: a flat wooden boat with plank lines, a lantern post at the bow and its reflection. */
const drawFerryBoat = (c, random) => {
  // Its dark reflection, broken up by the water.
  for (let y = 166; y <= 180; y += 2) {
    for (let x = 130; x <= 272; x++) if (random() < 0.75 - (y - 166) * 0.04) blendPixel(c, x, y, '#2a2c3a', 0.55)
  }
  c.polygon([[112, 139], [126, 146], [274, 146], [288, 141], [280, 157], [262, 165], [138, 165], [120, 157]], soft('#6e4a30'))
  ;[151, 156, 161].forEach((y) => stroke(c, [124, y], [276, y], '#4e321f'))
  ;[150, 190, 230].forEach((x) => stroke(c, [x, 147], [x + 2, 164], '#4e321f'))
  c.rect(122, 143, 278, 145, soft('#94683f'))
  // Cargo: a coil of rope and a small crate.
  c.rect(150, 128, 170, 142, soft('#8a6440'))
  stroke(c, [150, 135], [170, 135], '#5e4028')
  c.ellipse(186, 140, 8, 3, soft('#b09a6a'))
  fillEllipse(c, 186, 140, 4, 1, '#6a5a3a')
  // The lantern post at the bow.
  c.rect(130, 104, 132, 143, soft('#5a3c28'))
  stroke(c, [131, 104], [139, 104], '#3a2a1e')
  lantern(c, 139, 107, { glowRadius: 32 })
}

/** The hooded ferryman at the stern, one hand out for the toll and one on his pole. */
const drawFerryman = (c) => {
  const robe = '#5c5f70'
  // His long pole, angled down into the water behind the stern.
  c.line([246, 58], [284, 178], 3, soft('#8a6a44'))
  haze(c, 276, 160, 290, 180, '#4a5266', () => 0.5)
  stroke(c, [276, 168], [292, 168], '#8e8ea4')
  c.polygon([[222, 146], [226, 104], [231, 96], [245, 96], [250, 104], [256, 146]], soft(robe))
  folds(c, [[[232, 110], [228, 145]], [[240, 108], [240, 145]], [[247, 112], [251, 145]]], tint(robe, -0.32))
  stroke(c, [227, 118], [250, 118], '#a68e5c')
  stroke(c, [227, 119], [250, 119], '#7a6a44')
  // The arm reaching out, palm up, for the silver.
  c.line([229, 101], [210, 113], 5, soft(robe))
  c.ellipse(207, 113, 3.5, 2.5, soft(SKIN_OLD))
  dots(c, [[205, 112], [206, 112]], '#f0d8c0')
  // The arm on the pole.
  c.line([247, 100], [256, 103], 4, soft(robe))
  c.ellipse(257, 103, 2.5, 2.5, soft(SKIN_OLD))
  // Hood, shadowed face and grey beard.
  c.ellipse(238, 88, 11, 12, soft(robe))
  fillPoly(c, [[244, 80], [252, 92], [246, 96]], tint(robe, -0.2))
  fillEllipse(c, 236, 91, 7, 8, '#221f2a')
  face(c, 235, 91, { rx: 4.5, ry: 5.5, skin: '#c8ab96', eyeGap: 2, wrinkles: true })
  c.polygon([[231, 95], [239, 95], [238, 104], [235, 109], [232, 103]], soft('#cfcfd2'))
}

/**
 * fog: "A cold fog rolls off the marsh and swallows the road. Somewhere inside it, bones are
 * clicking." Night: a road running into a bank of fog over a marsh, dead trees, faint skeletons
 * and hounds in the fog with glowing eyes, and a lonely lantern on a post at the roadside.
 */
const fog = (c) => {
  const random = seeded(202)
  gradient(c, 0, 116, ['#070a18', '#0c132a', '#162040', '#232f52'])
  stars(c, random, 110, 80)
  moon(c, 318, 30, 10, { halo: '#56688e' })
  // Far treeline and dead trees on the low ridge.
  hills(c, { top: 112, amp: 3, seed: 11, color: '#121830', bottom: 124, roughness: 2 })
  ;[[40, 112, 16], [118, 110, 12], [250, 111, 14], [342, 112, 18]].forEach(([x, y, size]) => deadTree(c, random, x, y, size, -Math.PI / 2, 2, '#121830'))
  // The marsh: dark ground with pools that catch the starlight.
  gradient(c, 118, 215, ['#1a2530', '#16222a', '#121b22'], { solidPart: 0.5 })
  ;[[60, 150, 34, 5], [320, 144, 40, 5], [110, 182, 30, 6], [352, 190, 26, 6]].forEach(([x, y, rx, ry]) => {
    fillEllipse(c, x, y, rx, ry, '#1f2c46')
    ripples(c, random, x - rx * 0.7, y - ry * 0.4, x + rx * 0.5, y + ry * 0.4, '#3c4c72', '#18223a', 10)
  })
  speckle(c, random, 0, 122, WIDTH, 215, ['#223238', '#2a3c3a', '#101820'], 500)
  // The road running away into the fog, with two cart ruts.
  fillPoly(c, [[183, 118], [201, 118], [300, 216], [84, 216]], '#3a3b46')
  fillPoly(c, [[183, 118], [186, 118], [104, 216], [84, 216]], '#2c2d38')
  stroke(c, [189, 120], [150, 216], '#2e2f39')
  stroke(c, [195, 120], [236, 216], '#2e2f39')
  speckle(c, random, 120, 160, 270, 215, ['#4a4b56', '#2a2b34'], 160, 2)
  // Shapes in the fog: skeletons standing about, and low bone hounds.
  const figure = '#2c3454'
  ;[[96, 146, 38], [148, 136, 28], [262, 140, 32], [304, 152, 42]].forEach(([x, feet, h]) => skeletonShape(c, x, feet, h, figure))
  ;[[200, 150], [124, 166]].forEach(([x, feet]) => houndShape(c, x, feet, figure))
  // The fog itself: heavy far away, in wisps closer to us.
  haze(c, 0, 80, WIDTH - 1, 215, '#8c98b6', (x, y) => {
    const far = 0.6 * Math.max(0, 1 - Math.abs(y - 124) / 34)
    const wisp1 = 0.45 * Math.max(0, 1 - Math.abs(y - (156 + 6 * Math.sin(x * 0.035))) / 9)
    const wisp2 = 0.35 * Math.max(0, 1 - Math.abs(y - (182 + 5 * Math.sin(x * 0.05 + 2))) / 7)
    return far + wisp1 + wisp2
  })
  // One skeleton has walked out of the fog bank, close enough to see its bones.
  skeletonShape(c, 326, 186, 54, '#8a92aa')
  skull(c, 326, 138, 5, { bone: '#a8aec0', socket: '#141a2c' })
  haze(c, 300, 170, 352, 190, '#8c98b6', (x, y) => 0.4 * Math.max(0, 1 - Math.abs(y - (180 + 3 * Math.sin(x * 0.1))) / 8))
  glow(c, 326, 139, 9, '#7af2dc', 0.45)
  dots(c, [[324, 139], [328, 139]], '#b8fff2')
  // Eyes glinting through the fog.
  ;[[96, 116], [148, 113], [262, 114], [304, 119], [198, 143], [122, 159]].forEach(([x, y]) => {
    glow(c, x, y, 7, '#7af2dc', 0.5)
    dots(c, [[x - 2, y], [x + 2, y]], '#b8fff2')
  })
  // Foreground: a crooked dead tree, the lantern post, reeds and a skull at the roadside.
  deadTree(c, seeded(5), 20, 215, 70, -Math.PI / 2 + 0.12, 7, '#0b0f18')
  c.rect(58, 146, 60, 210, soft('#3a2c22'))
  stroke(c, [59, 146], [70, 146], '#2a2018')
  lantern(c, 70, 149, { glowRadius: 40, strength: 0.5 })
  ;[[330, 7], [8, 5], [100, 4]].forEach(([x, n]) => {
    for (let k = 0; k < n; k++) reed(c, x + k * 4, 213, 22 + ((k * 5) % 10), '#2a3a2e', k % 2 ? '#3a2a1e' : null)
  })
  skull(c, 270, 204, 5, { bone: '#9aa0a8' })
  vignette(c, '#03050c', 0.6)
}

/** A faint standing skeleton in the fog: skull, ribs, bony arms and legs, all one colour. */
const skeletonShape = (c, x, feet, h, color) => {
  const s = h / 40
  fillEllipse(c, x, feet - 36 * s, 4 * s, 4 * s, color)
  stroke(c, [x, feet - 32 * s], [x, feet - 18 * s], color)
  for (let i = 0; i < 4; i++) stroke(c, [x - 5 * s, feet - (29 - i * 3) * s], [x + 5 * s, feet - (29 - i * 3) * s], color)
  polyline(c, [[x - 6 * s, feet - 30 * s], [x - 9 * s, feet - 20 * s], [x - 8 * s, feet - 13 * s]], color)
  polyline(c, [[x + 6 * s, feet - 30 * s], [x + 9 * s, feet - 21 * s], [x + 11 * s, feet - 15 * s]], color)
  stroke(c, [x - 4 * s, feet - 17 * s], [x + 4 * s, feet - 17 * s], color)
  stroke(c, [x - 3 * s, feet - 17 * s], [x - 4 * s, feet], color)
  stroke(c, [x + 3 * s, feet - 17 * s], [x + 5 * s, feet], color)
}

/** A faint bone hound: a long low body, a head held forward and four thin legs. */
const houndShape = (c, x, feet, color) => {
  fillEllipse(c, x, feet - 9, 11, 4, color)
  fillEllipse(c, x - 13, feet - 13, 5, 3.5, color)
  fillPoly(c, [[x - 18, feet - 12], [x - 22, feet - 10], [x - 17, feet - 10]], color)
  ;[-8, -4, 5, 9].forEach((dx) => stroke(c, [x + dx, feet - 6], [x + dx + (dx < 0 ? -1 : 1), feet], color))
  polyline(c, [[x + 11, feet - 10], [x + 17, feet - 14], [x + 20, feet - 13]], color)
}

/**
 * forge: "An abandoned smithy by the road still has coal, a whetstone and an anvil. There is time
 * for one job before dark." Late afternoon: a timber-framed smithy with a sagging, broken roof and
 * a stone chimney, a cold hearth with a heap of coal inside, an anvil on a stump and a whetstone wheel.
 */
const forge = (c) => {
  const random = seeded(303)
  gradient(c, 0, 128, ['#4f8cc8', '#6aa4d6', '#8dbde2', '#b9d6e6', '#e4e4d8'])
  puffyCloud(c, 70, 34, 16)
  puffyCloud(c, 300, 22, 12)
  puffyCloud(c, 210, 52, 9, { light: '#ffffff', base: '#eef2f2', shade: '#cdd8de' })
  hills(c, { top: 118, amp: 8, seed: 21, color: '#86a9b0', rim: '#a2c0c2', bottom: 140 })
  hills(c, { top: 128, amp: 6, seed: 23, color: '#5e8f74', rim: '#74a684', bottom: 145 })
  for (let x = -10; x < WIDTH + 10; x += 14) leafyTree(c, random, x + random() * 6, 140, 9 + random() * 5, '#3f7048', '#4a3a2a')
  gradient(c, 138, 215, ['#5e9c48', '#55913f', '#4a8338'], { solidPart: 0.6 })
  speckle(c, random, 0, 140, WIDTH, 215, ['#6fb058', '#447a34', '#80be62'], 700)
  // The dirt road along the front.
  fillPoly(c, [[0, 196], [120, 186], [260, 184], [384, 190], [384, 208], [260, 200], [120, 203], [0, 216]], '#9a8260')
  speckle(c, random, 0, 186, WIDTH, 210, ['#83704f', '#b09a74'], 180)
  for (let i = 0; i < 40; i++) tuft(c, Math.floor(random() * WIDTH), 150 + Math.floor(random() * 60), 4 + Math.floor(random() * 4), '#447a34', '#7cbc5c')
  drawSmithy(c, random)
  drawAnvil(c, 270, 182)
  drawWhetstone(c, 330, 180)
}

/** The smithy: plaster and dark timber walls, a shingled roof with a hole, a chimney and the open forge bay. */
const drawSmithy = (c, random) => {
  // Its shadow on the grass (light comes from the top left, so it falls to the right).
  fillPoly(c, [[230, 176], [262, 178], [250, 160], [230, 156]], '#3f7030')
  // Stone chimney at the back.
  c.rect(196, 48, 216, 110, soft('#7a7670'))
  for (let y = 52; y < 108; y += 6) {
    stroke(c, [197, y], [215, y], '#5a5650')
    for (let x = 198 + ((y / 6) % 2) * 5; x < 215; x += 10) stroke(c, [x, y], [x, y + 5], '#5a5650')
  }
  c.rect(193, 44, 219, 49, soft('#8a8680'))
  // Walls: plaster between dark beams.
  fillRect(c, 60, 100, 230, 176, '#c2b08e')
  fillRect(c, 60, 100, 230, 112, '#a8977a')
  speckle(c, random, 62, 102, 228, 174, ['#b0a080', '#d0c0a0', '#a08c70'], 260)
  ;[60, 104, 186, 228].forEach((x) => c.rect(x, 100, x + 3, 176, soft('#5a3e2a')))
  c.rect(60, 100, 231, 104, soft('#5a3e2a'))
  c.rect(60, 136, 104, 139, soft('#5a3e2a'))
  c.rect(186, 136, 231, 139, soft('#5a3e2a'))
  c.line([64, 104], [104, 136], 3, soft('#5a3e2a'))
  c.line([190, 136], [228, 104], 3, soft('#5a3e2a'))
  // A shuttered window, one shutter hanging loose.
  c.rect(200, 144, 216, 162, soft('#2a2220'))
  c.rect(198, 143, 206, 163, soft('#7a5a3a'))
  c.polygon([[211, 146], [220, 150], [219, 168], [210, 164]], soft('#7a5a3a'))
  // The open forge bay: dark inside, a brick hearth with a heap of cold coal and the last embers.
  c.rect(110, 116, 180, 176, { ...solid('#2a1f1a'), edge: '#5a3e2a' })
  fillPoly(c, [[138, 116], [152, 116], [168, 131], [122, 131]], '#6a3a2a')
  for (let y = 120; y < 131; y += 4) stroke(c, [134 - (y - 116), y], [156 + (y - 116), y], '#4a2a1e')
  c.rect(122, 140, 168, 176, soft('#8a4a36'))
  for (let y = 144; y < 176; y += 5) stroke(c, [123, y], [167, y], '#5e3024')
  c.rect(124, 132, 166, 140, soft('#6a3a2a'))
  c.ellipse(145, 138, 16, 6, soft('#2a2a30'))
  speckle(c, random, 132, 133, 158, 141, ['#3e3e48', '#18181e'], 60, 2)
  dots(c, [[140, 138], [147, 136], [151, 139], [143, 140]], '#d8562a')
  dots(c, [[147, 137]], '#ffb050')
  glow(c, 145, 138, 16, '#ff7a3a', 0.35)
  // Tongs and a hammer hanging inside.
  stroke(c, [116, 120], [118, 138], '#5a5a62')
  stroke(c, [119, 120], [120, 138], '#6a6a72')
  // Roof: shingle rows, sagging a little, with a broken hole showing the rafters.
  c.polygon([[44, 104], [142, 60], [246, 104], [236, 106], [52, 106]], soft('#7e4c34'))
  for (let row = 0; row < 8; row++) {
    const y = 66 + row * 5
    const half = ((y - 60) / 44) * 100
    stroke(c, [142 - half, y], [142 + half, y], '#5a3424')
    for (let x = 142 - half + (row % 2) * 4; x < 142 + half; x += 8) put(c, Math.round(x), y + 2, '#5a3424')
  }
  stroke(c, [44, 104], [142, 60], '#a06a48')
  fillPoly(c, [[150, 74], [170, 82], [166, 94], [146, 90]], '#24180f')
  ;[154, 160].forEach((x) => stroke(c, [x, 75], [x + 4, 92], '#6a4a30'))
  // Ivy climbing the left corner (nobody has worked here in a long time).
  for (let i = 0; i < 70; i++) put(c, 60 + Math.floor(random() * 14), 120 + Math.floor(random() * 56), random() < 0.5 ? '#3e7434' : '#5a9a44')
}

/** An anvil on a tree stump, with a hammer resting on it. */
const drawAnvil = (c, x, base) => {
  fillEllipse(c, x + 6, base + 2, 22, 4, '#3f7030')
  c.rect(x - 10, base - 18, x + 10, base, soft('#6e5034'))
  c.ellipse(x, base - 18, 10, 3, soft('#a8845a'))
  c.polygon([[x - 16, base - 30], [x + 14, base - 30], [x + 22, base - 28], [x + 10, base - 25], [x + 6, base - 22], [x - 8, base - 22], [x - 12, base - 26]], soft('#4c525e'))
  c.rect(x - 6, base - 22, x + 6, base - 19, soft('#3c424c'))
  stroke(c, [x - 15, base - 30], [x + 13, base - 30], '#9aa2b0')
  c.line([x - 10, base - 33], [x + 6, base - 36], 2, soft('#7a5434'))
  c.rect(x + 4, base - 40, x + 10, base - 33, soft('#5a606c'))
}

/** A whetstone: a round grinding stone on a wooden frame with a crank handle. */
const drawWhetstone = (c, x, base) => {
  fillEllipse(c, x + 6, base + 2, 20, 4, '#3f7030')
  c.line([x - 12, base], [x - 4, base - 20], 3, soft('#6e5034'))
  c.line([x + 12, base], [x + 4, base - 20], 3, soft('#6e5034'))
  c.ellipse(x, base - 24, 12, 12, soft('#9a9488'))
  c.ellipse(x, base - 24, 4, 4, soft('#6a6458'))
  c.rect(x - 1, base - 25, x + 1, base - 23, soft('#3a3a3a'))
  c.line([x + 1, base - 24], [x + 14, base - 30], 2, soft('#5a5a5a'))
  c.rect(x + 13, base - 34, x + 15, base - 29, soft('#7a5434'))
  c.rect(x + 16, base - 8, x + 26, base, soft('#6a5038'))
  fillRect(c, x + 17, base - 7, x + 25, base - 6, '#5a88b0')
}

/**
 * frost_altar: "Deep in a cold vault, a crystal staff rests on an altar covered in frost. The walls
 * are lined with frozen skeletons in blue robes." A stone vault with icicles, four alcoves of
 * ice-locked skeletons, and a frosted altar with the glowing crystal staff on top.
 */
const frostAltar = (c) => {
  const random = seeded(404)
  drawFrostWall(c, random)
  ;[40, 104, 280, 344].forEach((x) => drawIceAlcove(c, x, 58, 150))
  // Floor of flagstones running back to the wall.
  gradient(c, 160, 215, ['#283248', '#30405a', '#38486a'], { solidPart: 0.5 })
  ;[166, 176, 190, 207].forEach((y) => stroke(c, [0, y], [WIDTH - 1, y], '#1c2436'))
  for (let i = -8; i <= 8; i++) stroke(c, [192 + i * 22, 160], [192 + i * 52, 216], '#1c2436')
  speckle(c, random, 0, 162, WIDTH, 215, ['#a8c8e8', '#6e8cb0'], 160)
  drawAltar(c, random)
  // Icicles hanging from the vault ceiling.
  for (let x = 4; x < WIDTH; x += 9 + Math.floor(random() * 8)) {
    const length = 6 + Math.floor(random() * 18)
    fillPoly(c, [[x - 3, 0], [x + 3, 0], [x + 0.5, length]], '#b8dcf4')
    stroke(c, [x - 1, 0], [x, length - 3], '#eef8ff')
  }
  // The crystal's cold light over everything near it, then dark corners.
  glow(c, 236, 112, 120, '#7fdcff', 0.45)
  glow(c, 236, 112, 30, '#d8faff', 0.6)
  vignette(c, '#04060e', 0.75)
  dots(c, [[236, 98], [236, 96], [230, 112], [242, 112], [236, 126]], '#ffffff')
  ;[[210, 96], [256, 92], [222, 82], [262, 128]].forEach(([x, y]) => dots(c, [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#c8f6ff'))
}

/** The vault's back wall: blue-grey bricks of slightly different shades, with frost on their tops. */
const drawFrostWall = (c, random) => {
  fillRect(c, 0, 0, WIDTH - 1, 160, '#222a3e')
  for (let row = 0; row * 10 < 160; row++) {
    const offset = row % 2 ? 11 : 0
    for (let x = -offset; x < WIDTH; x += 22) {
      const shade = tint('#3e4c68', (random() - 0.5) * 0.18)
      c.rect(x + 1, row * 10 + 1, x + 20, row * 10 + 8, soft(shade))
      if (random() < 0.55) stroke(c, [x + 2, row * 10 + 1], [x + 6 + Math.floor(random() * 12), row * 10 + 1], '#a8c4e0')
    }
  }
  // A deeper arch behind the altar, where the vault runs back into darkness.
  c.ellipse(192, 96, 64, 64, solid('#161c2c'), FLAT)
  fillRect(c, 128, 96, 256, 160, '#161c2c')
  for (let i = 0; i < 13; i++) {
    const angle = Math.PI + (i / 12) * Math.PI
    c.line([192 + Math.cos(angle) * 62, 96 + Math.sin(angle) * 62], [192 + Math.cos(angle) * 74, 96 + Math.sin(angle) * 74], 7, soft('#56647e'))
  }
  c.rect(118, 96, 129, 160, soft('#56647e'))
  c.rect(255, 96, 266, 160, soft('#56647e'))
}

/** An arched alcove with a skeleton in blue robes standing inside, locked in clear blue ice. */
const drawIceAlcove = (c, x, top, bottom) => {
  const half = 20
  c.ellipse(x, top + half, half + 5, half + 5, soft('#5a6880'))
  c.rect(x - half - 5, top + half, x + half + 5, bottom, soft('#5a6880'))
  c.ellipse(x, top + half, half, half, solid('#121828'), FLAT)
  fillRect(c, x - half, top + half, x + half, bottom - 2, '#121828')
  // The skeleton: a hooded blue robe, a skull in the hood, bony hands folded in front.
  const robe = '#3a5ca8'
  c.polygon([[x - 13, bottom - 2], [x - 9, top + 34], [x + 9, top + 34], [x + 13, bottom - 2]], soft(robe))
  folds(c, [[[x - 4, top + 40], [x - 6, bottom - 3]], [[x + 4, top + 40], [x + 6, bottom - 3]]], tint(robe, -0.35))
  c.ellipse(x, top + 28, 9, 10, soft(robe))
  fillEllipse(c, x, top + 30, 6, 7, '#0e1424')
  skull(c, x, top + 29, 4.5)
  dots(c, [[x - 3, top + 52], [x - 1, top + 52], [x + 1, top + 52], [x + 3, top + 52], [x - 2, top + 53], [x + 2, top + 53]], BONE)
  // The ice: a blue tint over the whole alcove, brighter streaks across it, frost piled at its foot.
  haze(c, x - half, top, x + half, bottom - 2, '#9ad4f4', (px, py) => (Math.hypot(px - x, Math.max(0, top + half - py)) <= half ? 0.42 : 0))
  stroke(c, [x - 14, top + 50], [x - 4, top + 32], '#d8f2ff')
  stroke(c, [x - 12, top + 54], [x - 6, top + 43], '#d8f2ff')
  stroke(c, [x + 5, top + 76], [x + 13, top + 62], '#bfe6fa')
  dots(c, [[x - 9, top + 22], [x + 10, top + 40], [x - 13, top + 70]], '#ffffff')
  fillPoly(c, [[x - half, bottom - 2], [x - 8, bottom - 9], [x + 4, bottom - 6], [x + half, bottom - 10], [x + half, bottom - 2]], '#dcefff')
}

/** The altar: a stone block with steps, a heavy frosted slab, icicles, glowing runes and the crystal staff. */
const drawAltar = (c, random) => {
  c.rect(124, 176, 260, 186, soft('#4a5670'))
  c.rect(134, 166, 250, 176, soft('#56627c'))
  c.rect(146, 128, 238, 166, soft('#5e6c88'))
  c.rect(136, 120, 248, 129, soft('#6c7a96'))
  // Snow on the slab, spilling over its edge, and icicles under it.
  fillPoly(c, [[134, 120], [150, 116], [190, 118], [230, 115], [250, 119], [250, 124], [236, 126], [214, 123], [180, 126], [150, 124], [134, 125]], '#e6f2ff')
  stroke(c, [140, 117], [180, 117], '#ffffff')
  for (let x = 140; x < 246; x += 6 + Math.floor(random() * 5)) fillPoly(c, [[x - 2, 129], [x + 2, 129], [x, 129 + 4 + random() * 8]], '#c6e4f8')
  // Runes carved into the front, glowing faintly.
  ;[160, 178, 196, 214].forEach((x, i) => {
    polyline(c, [[x, 140], [x + 6, 146 + (i % 2) * 4], [x, 154], [x + 6, 158]], '#7fdcff')
    glow(c, x + 3, 149, 10, '#5ac8ff', 0.25)
  })
  // The staff: a pale silver shaft lying on the slab with a big crystal at its head.
  c.line([150, 114], [226, 110], 3, soft('#6e84a6'))
  stroke(c, [152, 113], [224, 109], '#c8d8ec')
  c.ellipse(186, 112, 3, 2.5, soft('#8a9ab8'))
  c.polygon([[236, 96], [246, 112], [236, 130], [226, 112]], { base: '#9ae8ff', light: '#e4fcff', shade: '#56b8e8', edge: '#3a8ac4' })
  fillPoly(c, [[236, 100], [240, 112], [236, 124], [234, 112]], '#d8faff')
}

/**
 * frozen_lake: "A lake has frozen solid in the middle of summer. Under the ice, a skeleton in a blue
 * robe stares up at you, still holding a crystal staff." Night: summer pines on the far shore under
 * the moon, a sheet of cracked ice, and the robed skeleton lying beneath it with faintly glowing eyes.
 */
const frozenLake = (c) => {
  const random = seeded(505)
  gradient(c, 0, 98, ['#08112a', '#0e1a3a', '#17284c', '#233a62'])
  stars(c, random, 120, 80)
  moon(c, 300, 30, 12)
  hills(c, { top: 92, amp: 6, seed: 31, color: '#18284a', bottom: 104 })
  for (let x = 0; x < WIDTH; x += 9) pine(c, x + random() * 6, 100, 10 + random() * 10, 8, '#142a3a', null)
  for (let x = 0; x < WIDTH; x += 7) {
    pine(c, x + random() * 4, 104, 12 + random() * 24, 9 + random() * 5, '#10261f', '#1a3a2c')
  }
  // The far shore, white with frost where it meets the ice.
  fillPoly(c, [[0, 102], [100, 104], [200, 101], [300, 104], [384, 102], [384, 108], [0, 108]], '#24402e')
  fillPoly(c, [[0, 106], [120, 108], [260, 106], [384, 107], [384, 110], [0, 110]], '#d8ecf8')
  // The ice: pale blue, brighter nearer us, with the moon's light on it.
  gradient(c, 110, 215, ['#5d84a8', '#6a92b6', '#7aa2c4', '#88b0d0'], { solidPart: 0.5 })
  haze(c, 270, 110, 330, 215, '#cfe6f6', (x, y) => 0.35 * Math.max(0, 1 - Math.abs(x - 300) / (10 + (y - 110) * 0.25)))
  // Frost and snow dusting on top of the ice (thin over the body, so it shows through).
  speckle(c, random, 0, 112, WIDTH, 215, ['#b8d8ee', '#e4f2fc', '#a4c6e0'], 420, 4)
  drawSkeletonUnderIce(c)
  speckle(c, random, 0, 112, WIDTH, 215, ['#c8e2f4', '#e4f2fc'], 90, 3)
  // Cracks running across the ice, each with a light edge where the ice breaks.
  const cracks = [
    [[40, 216], [70, 190], [96, 184], [120, 160]],
    [[96, 184], [84, 168], [90, 150]],
    [[384, 170], [340, 176], [310, 196], [300, 216]],
    [[340, 176], [330, 156], [344, 140]],
    [[250, 116], [276, 128], [310, 124]],
  ]
  cracks.forEach((points) => {
    polyline(c, points.map(([x, y]) => [x + 1, y + 1]), '#e8f6ff')
    polyline(c, points, '#36587c')
  })
  // Summer reeds poking out of the ice at the near edge.
  ;[[6, 6], [352, 7]].forEach(([x, n]) => {
    for (let k = 0; k < n; k++) reed(c, x + k * 4, 215, 16 + ((k * 7) % 12), k % 2 ? '#4a7a44' : '#5e9452', k % 3 === 0 ? '#5a3a22' : null)
  })
  vignette(c, '#060c1c', 0.55)
}

/**
 * The blue-robed skeleton lying on its back under the ice, staff in hand, seen through a blue tint.
 * It lies with its head away from us and its feet toward us, so from the shore it looks like a
 * figure seen from the front, leaning a little. `along(u, v)` turns body positions into picture
 * positions: u runs from the head (0) down to the feet, v across the body (negative = its right side).
 */
const drawSkeletonUnderIce = (c) => {
  const head = [150, 124]
  const down = [0.55, 0.83]
  const across = [0.83, -0.55]
  const along = (u, v) => [head[0] + down[0] * u + across[0] * v, head[1] + down[1] * u + across[1] * v]
  const middle = along(40, 0)
  const inWindow = (x, y) => ((x - middle[0]) / 100) ** 2 + ((y - middle[1]) / 56) ** 2
  // Clear, dark ice over deep water around the body, so it stands out.
  haze(c, 60, 110, 320, 215, '#1a3058', (x, y) => (inWindow(x, y) < 1 ? 0.6 * (1 - inWindow(x, y)) + 0.25 : 0))
  const robe = '#3256a4'
  // The staff lying beside it, crystal end past its head.
  c.line(along(-26, -32), along(88, -32), 3, soft('#a8bacb'))
  const tip = along(-32, -32)
  c.polygon([[tip[0], tip[1] - 9], [tip[0] + 6, tip[1]], [tip[0], tip[1] + 9], [tip[0] - 6, tip[1]]], { base: '#8ae0ff', light: '#d8faff', shade: '#4aa8e0', edge: '#2a7ab8' })
  // Sleeves spread out: one reaching to the staff, one lying loose.
  c.line(along(16, -12), along(30, -30), 7, soft(robe))
  c.line(along(16, 12), along(40, 30), 7, soft(robe))
  // The robe, widening to a ragged hem, with folds, and the foot bones poking out.
  c.polygon([along(10, -13), along(10, 13), along(84, 25), along(88, 14), along(84, 4), along(89, -8), along(84, -25)], soft(robe))
  folds(c, [[along(28, -6), along(82, -14)], [along(28, 6), along(82, 14)], [along(36, 0), along(86, 0)]], tint(robe, -0.35))
  ;[-8, 8].forEach((v) => c.ellipse(...along(92, v), 4, 2.5, soft(BONE)))
  // Bony hands: one gripping the staff, one open.
  c.ellipse(...along(31, -32), 3.5, 3.5, soft(BONE))
  const open = along(42, 31)
  c.ellipse(...open, 3, 3, soft(BONE))
  ;[-2, 0, 2].forEach((k) => stroke(c, open, [open[0] + 4 + k, open[1] + 4], BONE))
  // The hood with the skull staring up out of it.
  c.ellipse(...along(0, 0), 14, 15, soft(robe))
  fillEllipse(c, ...along(1, 0), 9, 10, '#0c1226')
  skull(c, ...along(0, 0), 7.5)
  // Everything under the ice is seen through it: a blue tint over the whole window.
  haze(c, 60, 110, 320, 215, '#5a82aa', (x, y) => (inWindow(x, y) < 1.1 ? 0.4 : 0))
  // Glare on the ice's surface, slanting across the body.
  ;[[-34, 4], [40, -6]].forEach(([dx, dy]) => stroke(c, [middle[0] + dx - 12, middle[1] + dy + 18], [middle[0] + dx + 12, middle[1] + dy - 18], '#9ec2e0'))
  // Its eyes, and the crystal, still glow faintly through the ice.
  const eyes = along(1, 0)
  glow(c, eyes[0], eyes[1], 16, '#7ff0ff', 0.45)
  dots(c, [[eyes[0] - 3, eyes[1]], [eyes[0] + 3, eyes[1] - 1]], '#c8fcff')
  glow(c, tip[0], tip[1], 26, '#7fdcff', 0.45)
}

/**
 * ghost_ship: "A ship with tattered sails has run aground on the beach. Its lanterns are lit, but
 * nobody alive is aboard." Night by the sea: a big moon, a dark wooden ship tilted on the sand with
 * ragged sails and lit lanterns, pale ghostly crew on deck, and the tide washing up the beach.
 */
const ghostShip = (c) => {
  const random = seeded(606)
  gradient(c, 0, 116, ['#080d1e', '#0e1630', '#18234a', '#26345c', '#34446c'])
  stars(c, random, 100, 90)
  moon(c, 70, 40, 16)
  cloudStreak(c, 110, 58, 50, 2, '#1e2a4c', '#5a6c94', false)
  cloudStreak(c, 300, 30, 60, 2, '#1a2444', '#3e4e78', false)
  // The sea, with the moon's path on it.
  gradient(c, 116, 160, ['#22325a', '#1c2a4c', '#17233e'], { solidPart: 0.5 })
  lightPath(c, random, 70, 118, 156, 18, ['#c8d4ec', '#8ea2c8'])
  ripples(c, random, 0, 118, WIDTH, 158, '#3a4c78', '#121c32', 200)
  // The beach: night-grey sand, a dark wet band and lines of foam where the waves reach.
  gradient(c, 152, 215, ['#3a3c50', '#46465a', '#524f62'], { solidPart: 0.5 })
  fillPoly(c, [[0, 152], [384, 152], [384, 160], [250, 164], [120, 162], [0, 166]], '#2a2e44')
  polyline(c, [[0, 164], [60, 161], [120, 163], [200, 160], [270, 164], [384, 158]], '#b8c6dc')
  polyline(c, [[0, 168], [90, 170], [170, 166], [260, 170], [384, 167]], '#8a9ab6')
  speckle(c, random, 0, 170, WIDTH, 215, ['#5e5a6c', '#3a3a4c', '#625e70'], 400)
  drawGhostShip(c)
  // Low mist on the water, a barrel and a broken spar washed up in front.
  haze(c, 0, 140, WIDTH - 1, 172, '#7a8eb4', (x, y) => 0.3 * Math.max(0, 1 - Math.abs(y - (156 + 4 * Math.sin(x * 0.04))) / 10))
  fillEllipse(c, 54, 204, 14, 3, '#2e2e40')
  c.rect(44, 184, 62, 204, soft('#5a4030'))
  ;[186, 194, 202].forEach((y) => c.rect(43, y, 63, y + 1, soft('#3a3438')))
  ;[48, 54, 60].forEach((x) => stroke(c, [x, 188], [x, 200], '#4a3428'))
  c.line([300, 206], [372, 192], 5, soft('#4e3a2c'))
  polyline(c, [[310, 204], [320, 210], [340, 206], [350, 212]], '#8a7a5a')
  vignette(c, '#03050c', 0.55)
}

/** The ship: a tilted dark hull with planks and a lit stern window, two masts with torn sails, lanterns and ghosts. */
const drawGhostShip = (c) => {
  // Tilted a little: the bow (left) has run up the sand higher than the stern.
  const tilt = (x, y) => [x, y + (x - 120) * 0.06]
  // Sand heaped against the hull where it ran aground, and its shadow.
  fillEllipse(c, 236, 160, 110, 8, '#2e2e40')
  // The bowsprit poking out over the beach.
  c.line(tilt(118, 106), [82, 90], 3, soft('#4a3a30'))
  // The raised cabin at the stern, with a lit window.
  c.polygon([tilt(286, 120), tilt(286, 102), tilt(330, 100), tilt(332, 120)], soft('#4a3830'))
  c.rect(316, 104, 326, 110, soft('#2a201c'))
  fillRect(c, 318, 106, 324, 109, '#ffd46e')
  glow(c, 321, 107, 14, '#ffd46e', 0.3)
  const hull = [[112, 104], [140, 120], [320, 120], [338, 100], [334, 128], [316, 150], [150, 150], [126, 132]].map(([x, y]) => tilt(x, y))
  c.polygon(hull, soft('#3c2e2a'))
  for (let k = 0; k < 4; k++) polyline(c, [tilt(132, 128 + k * 6), tilt(324, 126 + k * 6)], '#2a1e1c')
  polyline(c, [tilt(140, 121), tilt(320, 121)], '#6a5040')
  ;[180, 220, 260, 300].forEach((x) => {
    const [px, py] = tilt(x, 132)
    c.rect(px - 2, py - 2, px + 2, py + 2, soft('#2a201c'))
    dots(c, [[px, py]], '#ffd46e')
  })
  // A hole in the hull near the waterline.
  fillPoly(c, [tilt(240, 140), tilt(256, 138), tilt(260, 146), tilt(244, 148)], '#120c0e')
  // Masts, yards and torn sails.
  const masts = [[190, 30], [270, 22]]
  masts.forEach(([x, top]) => {
    const [bx, by] = tilt(x, 120)
    c.line([bx, by], [bx + 6, top], 3, soft('#4a3a30'))
    c.line([bx - 22, top + 12], [bx + 30, top + 10], 2, soft('#4a3a30'))
    drawTornSail(c, bx - 20, top + 14, 48, 56)
  })
  polyline(c, [[196, 30], [112, 104]], '#5a4c44')
  polyline(c, [[276, 22], [338, 100 + 13]], '#5a4c44')
  polyline(c, [[196, 30], [276, 22]], '#5a4c44')
  // Ghosts of the crew on deck: pale, see-through and glowing.
  ;[[160, 120], [226, 124], [300, 127]].forEach(([x, deck]) => drawWraith(c, x, deck))
  // Lanterns at bow, stern and on a mast.
  lantern(c, 130, 92, { glowRadius: 30 })
  lantern(c, 334, 94, { glowRadius: 30 })
  lantern(c, 204, 70, { glowRadius: 26, strength: 0.5 })
}

/** A ragged sail: a pale sheet with holes and a torn, uneven bottom edge, lit on its left side. */
const drawTornSail = (c, x, top, width, height) => {
  const bottom = Array.from({ length: 7 }, (_, i) => [x + width - (i * width) / 6, top + height - (i % 2 ? 10 : 0) - (i === 3 ? 14 : 0)])
  c.polygon([[x, top], [x + width, top - 2], ...bottom], { base: '#b8b8a4', light: '#d4d4c0', shade: '#8a8a7a', edge: '#6a6a5e' })
  fillEllipse(c, x + width * 0.3, top + height * 0.35, 4, 5, '#18234a')
  fillEllipse(c, x + width * 0.7, top + height * 0.55, 3, 4, '#1c2a4c')
  stroke(c, [x + width * 0.5, top + 2], [x + width * 0.45, top + height - 8], '#8a8a7a')
}

/** A wraith: a pale teal figure that fades out toward its tail, with dark empty eyes. */
const drawWraith = (c, x, deck) => {
  const top = deck - 38
  // A hooded body: widest at the shoulders, thinning to a wisp of a tail that curls to one side.
  haze(c, x - 16, top, x + 16, deck, '#9ff0dc', (px, py) => {
    const along = (py - top) / 38
    const half = along < 0.3 ? 4 + along * 22 : 10.6 - (along - 0.3) * 12
    const centre = x + (along > 0.6 ? (along - 0.6) * 14 : 0)
    return Math.abs(px - centre) <= half ? 0.8 - along * 0.5 : 0
  })
  // Thin arms hanging down, reaching a little forward.
  polyline(c, [[x - 8, top + 13], [x - 13, top + 22], [x - 14, top + 28]], '#b8fff0')
  polyline(c, [[x + 8, top + 13], [x + 12, top + 21], [x + 15, top + 25]], '#8ae6d0')
  // The hood and its dark face with two empty eyes.
  c.ellipse(x, top + 6, 6, 7, { base: '#b8fff0', light: '#e0fff8', shade: '#8ae6d0', edge: '#6ad0bc' })
  fillEllipse(c, x, top + 7, 3.5, 4, '#1a3a40')
  dots(c, [[x - 2, top + 6], [x + 1, top + 6]], '#e0fff8')
  glow(c, x, top + 18, 18, '#7af2dc', 0.3)
}

/**
 * gravedigger: "An old gravedigger is filling in fresh graves by lantern light. He says they keep
 * climbing back out." Night in a graveyard: a church and a dead tree against the sky, crooked
 * headstones, fresh mounds of earth with a bony hand pushing up out of one, and the old man with
 * his shovel in the warm circle of his lantern.
 */
const gravedigger = (c) => {
  const random = seeded(707)
  gradient(c, 0, 118, ['#080c1e', '#0e1430', '#182042', '#242e52'])
  stars(c, random, 90, 90)
  moon(c, 196, 30, 9, { halo: '#4a5a80' })
  cloudStreak(c, 206, 38, 30, 3, '#141c38', '#3a4a70', false)
  // The church and graveyard wall far behind.
  hills(c, { top: 116, amp: 3, seed: 41, color: '#101628', bottom: 130 })
  c.rect(24, 72, 84, 118, solid('#0e1424'), FLAT)
  fillPoly(c, [[20, 74], [54, 46], [88, 74]], '#0e1424')
  c.rect(84, 40, 100, 118, solid('#0e1424'), FLAT)
  fillPoly(c, [[82, 42], [92, 14], [102, 42]], '#0e1424')
  dots(c, [[92, 10], [92, 11], [92, 12], [91, 11], [93, 11]], '#0e1424')
  fillRect(c, 50, 88, 56, 98, '#e0b45a')
  fillRect(c, 90, 56, 94, 62, '#8a7040')
  deadTree(c, seeded(9), 330, 124, 34, -Math.PI / 2 - 0.1, 5, '#0c1222')
  // The ground: dark grass, lighter near the lantern.
  gradient(c, 118, 215, ['#1a2626', '#1e2c2a', '#22302c'], { solidPart: 0.5 })
  speckle(c, random, 0, 122, WIDTH, 215, ['#2a3c36', '#14201e', '#304436'], 600)
  // An iron fence along the back.
  stroke(c, [0, 126], [WIDTH - 1, 126], '#0c1018')
  for (let x = 2; x < WIDTH; x += 6) {
    stroke(c, [x, 118], [x, 132], '#0c1018')
    put(c, x, 117, '#0c1018')
  }
  // Headstones of every kind, nearer ones bigger.
  const stones = [
    [40, 150, 8, 'round'], [120, 144, 6, 'cross'], [168, 146, 6, 'round'], [310, 148, 7, 'square'], [356, 154, 8, 'cross'],
    [22, 192, 13, 'cross'], [86, 178, 11, 'square'], [350, 194, 14, 'round'], [140, 170, 9, 'broken'],
  ]
  stones.forEach(([x, base, size, kind]) => drawHeadstone(c, x, base, size, kind))
  drawFreshGraves(c, random)
  drawGravedigger(c)
  vignette(c, '#03050c', 0.6)
}

/** One headstone: a rounded or square slab, a cross, or a broken one, mossy at the foot. */
const drawHeadstone = (c, x, base, size, kind) => {
  const stone = soft('#646a7a')
  fillEllipse(c, x + 2, base, size * 1.2, size * 0.25, '#121a1a')
  if (kind === 'cross') {
    c.rect(x - size * 0.2, base - size * 2.2, x + size * 0.2, base, stone)
    c.rect(x - size * 0.7, base - size * 1.7, x + size * 0.7, base - size * 1.35, stone)
  } else if (kind === 'broken') {
    c.polygon([[x - size * 0.7, base], [x - size * 0.7, base - size * 1.2], [x, base - size * 0.9], [x + size * 0.3, base - size * 1.4], [x + size * 0.7, base - size], [x + size * 0.7, base]], stone)
  } else {
    c.rect(x - size * 0.7, base - size * 1.5, x + size * 0.7, base, stone)
    if (kind === 'round') c.ellipse(x, base - size * 1.5, size * 0.7, size * 0.55, stone)
    stroke(c, [x - size * 0.35, base - size], [x + size * 0.35, base - size], '#3e4250')
    stroke(c, [x - size * 0.35, base - size * 0.7], [x + size * 0.2, base - size * 0.7], '#3e4250')
  }
  dots(c, [[Math.round(x - size * 0.5), base - 1], [Math.round(x - size * 0.3), base - 2], [Math.round(x + size * 0.4), base - 1]], '#3e6a44')
}

/** Two heaps of fresh earth, one grave still open with a skeleton's hand reaching up out of it. */
const drawFreshGraves = (c, random) => {
  c.ellipse(200, 186, 40, 10, soft('#5a3e2c'))
  speckle(c, random, 166, 180, 236, 194, ['#6e4e38', '#4a3222'], 80, 2)
  fillPoly(c, [[150, 160], [210, 160], [214, 172], [146, 172]], '#120c0a')
  fillPoly(c, [[150, 160], [210, 160], [208, 163], [152, 163]], '#3a2a1e')
  c.ellipse(116, 196, 34, 9, soft('#5a3e2c'))
  // The bony hand pushing up out of the open grave.
  c.line([182, 172], [186, 152], 3, soft(BONE))
  ;[-4, -2, 0, 2].forEach((dx, i) => stroke(c, [186 + dx * 0.5, 152], [184 + dx, 145 - (i === 1 ? 2 : 0)], BONE))
  stroke(c, [188, 153], [192, 149], BONE)
}

/** The old gravedigger: hunched in a brown coat and cap, shovel in the earth, lantern on a stake beside him. */
const drawGravedigger = (c) => {
  const coat = '#5e4632'
  // His lantern on a stake, lighting the scene warmly.
  c.rect(298, 128, 300, 198, soft('#3a2a1e'))
  stroke(c, [299, 128], [308, 128], '#2a2018')
  lantern(c, 308, 131, { glowRadius: 90, strength: 0.75, light: '#ffc864' })
  // The shovel pushed into the grave mound.
  c.line([238, 120], [222, 186], 3, soft('#7a5a3a'))
  c.polygon([[216, 180], [228, 182], [226, 196], [214, 194]], soft('#7a7c84'))
  // Legs, coat, arms.
  c.line([252, 168], [248, 200], 6, soft('#3e3430'))
  c.line([266, 168], [270, 200], 6, soft('#3e3430'))
  c.rect(242, 199, 252, 202, soft('#2a201c'))
  c.rect(266, 199, 276, 202, soft('#2a201c'))
  c.polygon([[244, 174], [246, 132], [256, 124], [272, 128], [276, 174]], soft(coat))
  folds(c, [[[252, 140], [250, 172]], [[266, 136], [268, 172]]], tint(coat, -0.32))
  stroke(c, [246, 156], [275, 156], '#3a2a1e')
  c.line([252, 132], [238, 140], 5, soft(coat))
  c.ellipse(237, 140, 3, 3, soft(SKIN_OLD))
  c.line([262, 134], [234, 154], 5, soft(coat))
  c.ellipse(233, 156, 3, 3, soft(SKIN_OLD))
  // Head bent forward: stubbly face, a flat cap, grey hair at the sides.
  face(c, 258, 116, { rx: 6, ry: 7, wrinkles: true })
  dots(c, [[254, 121], [256, 122], [258, 122], [260, 122], [262, 121], [255, 123], [261, 123]], '#9a9090')
  fillPoly(c, [[250, 112], [252, 106], [262, 104], [268, 108], [266, 112]], '#4a3a2e')
  stroke(c, [248, 112], [266, 112], '#3a2c22')
  dots(c, [[252, 113], [252, 114], [264, 113], [264, 114]], '#b8b4ac')
}

/**
 * hedge_witch: "An old woman stirs a bubbling pot in a clearing. She offers each of you a cup and
 * swears it will make you stronger." Daytime in the forest: sunbeams through the leaves, a big
 * cauldron over a fire with green brew bubbling and steaming, and the old witch stirring it.
 */
const hedgeWitch = (c) => {
  const random = seeded(808)
  gradient(c, 0, 140, ['#c6e2bc', '#a4cca0', '#86b488', '#6a9a70'])
  // Tall trees far back in the forest, pale with distance; then nearer, darker rows.
  for (let x = 4; x < WIDTH; x += 22 + random() * 10) {
    const top = 20 + random() * 40
    fillRect(c, Math.round(x), Math.round(top), Math.round(x + 3), 132, '#9cc0a0')
    ;[[-8, 0, 14], [6, -6, 12], [0, -14, 10]].forEach(([dx, dy, r]) => fillEllipse(c, x + dx, top + dy, r, r * 0.8, '#aed0ac'))
  }
  for (let x = -6; x < WIDTH; x += 16) leafyTree(c, random, x + random() * 8, 128, 16 + random() * 8, '#7aa880', '#6a7a60')
  for (let x = -10; x < WIDTH; x += 26) leafyTree(c, random, x + random() * 10, 140, 22 + random() * 8, '#4e8452', '#4a3a2a')
  // The clearing's grass, with flowers and mushrooms.
  gradient(c, 136, 215, ['#6aa64e', '#5e9a44', '#548c3c'], { solidPart: 0.6 })
  speckle(c, random, 0, 138, WIDTH, 215, ['#7cba5c', '#4a8236', '#8ac668'], 700)
  for (let i = 0; i < 30; i++) tuft(c, Math.floor(random() * WIDTH), 150 + Math.floor(random() * 64), 4 + Math.floor(random() * 3), '#3e7430', '#82c062')
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(random() * WIDTH)
    const y = 146 + Math.floor(random() * 68)
    const color = ['#f4e4f0', '#f8d85a', '#e88ab0', '#b8a0e8'][i % 4]
    dots(c, [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], color)
    put(c, x, y, '#fff6a0')
  }
  ;[[60, 196], [72, 200], [330, 182]].forEach(([x, y]) => drawMushroom(c, x, y))
  // Big near tree trunks framing the clearing, with leaves hanging across the top.
  ;[[14, 22], [372, 18]].forEach(([x, w]) => {
    c.polygon([[x - w, 216], [x - w * 0.6, 0], [x + w * 0.6, 0], [x + w, 216]], soft('#4a3828'))
    for (let y = 10; y < 210; y += 9) stroke(c, [x - w * 0.3, y], [x - w * 0.2, y + 6], '#6a5038')
  })
  for (let x = -10; x < WIDTH + 10; x += 22) c.ellipse(x + random() * 8, 2 + random() * 8, 22, 14, soft('#2f5c34'))
  for (let x = 0; x < WIDTH; x += 30) c.ellipse(x + random() * 10, 14 + random() * 4, 12, 7, soft('#3e7442'))
  // Sunbeams slanting down into the clearing from the top left.
  haze(c, 40, 20, 344, 215, '#fff6c8', (x, y) => {
    const band = (x - y * 0.6 + 400) % 120
    return band > 0 && band < 14 ? 0.16 : 0
  })
  drawStumpWithCups(c, 108, 192)
  drawCauldron(c, random, 184, 186)
  drawWitch(c)
}

/** A red-capped mushroom with white spots. */
const drawMushroom = (c, x, y) => {
  c.rect(x - 1, y - 4, x + 1, y, soft('#ece0c8'))
  c.ellipse(x, y - 5, 4, 3, soft('#c83a32'))
  dots(c, [[x - 2, y - 6], [x + 1, y - 7]], '#ffffff')
}

/** A tree stump with clay cups set out on it. */
const drawStumpWithCups = (c, x, base) => {
  c.rect(x - 14, base - 18, x + 14, base, soft('#6a4c32'))
  c.ellipse(x, base - 18, 14, 4, soft('#b08a5e'))
  polyline(c, [[x - 6, base - 18], [x + 6, base - 18]], '#8a6a44')
  ;[-8, 0, 8].forEach((dx) => {
    c.rect(x + dx - 3, base - 27, x + dx + 3, base - 20, soft('#b8683e'))
    fillRect(c, x + dx - 2, base - 27, x + dx + 2, base - 27, '#3a6a30')
  })
}

/** The cauldron: a fat black pot on three legs over a log fire, full of bubbling green brew and steam. */
const drawCauldron = (c, random, x, base) => {
  // Logs and fire under it.
  c.line([x - 30, base + 4], [x + 22, base - 2], 6, soft('#6a4a30'))
  c.line([x - 22, base - 2], [x + 30, base + 4], 6, soft('#5a3e28'))
  flames(c, x, base, 40, 22, random)
  glow(c, x, base - 6, 44, '#ffa04a', 0.4)
  // The pot.
  ;[-20, 0, 20].forEach((dx) => c.line([x + dx * 0.9, base - 18], [x + dx, base - 2], 3, soft('#26262c')))
  c.ellipse(x, base - 30, 34, 24, { base: '#34343e', light: '#5a5a68', shade: '#1e1e24', edge: '#121216' })
  c.ellipse(x, base - 50, 30, 7, soft('#40404c'))
  // The brew, with bubbles, and green steam curling up with sparkles in it.
  fillEllipse(c, x, base - 50, 25, 4.5, '#5ad25a')
  fillEllipse(c, x - 6, base - 51, 12, 2, '#8af07a')
  ;[[-14, -51, 3], [2, -50, 2], [12, -52, 3], [-4, -53, 2]].forEach(([dx, dy, r]) => c.ellipse(x + dx, base + dy, r, r, soft('#a4ff8a')))
  glow(c, x, base - 56, 40, '#8aff8a', 0.35)
  haze(c, x - 40, base - 120, x + 40, base - 52, '#c8ffc8', (px, py) => {
    const sway = x + Math.sin(py * 0.12) * 10
    const width = 8 + (base - 52 - py) * 0.2
    return Math.abs(px - sway) < width ? 0.5 * (1 - (base - 52 - py) / 68) : 0
  })
  ;[[x - 8, base - 70], [x + 12, base - 84], [x - 2, base - 98], [x + 6, base - 64]].forEach(([sx, sy]) => dots(c, [[sx, sy], [sx - 1, sy], [sx + 1, sy], [sx, sy - 1], [sx, sy + 1]], '#eaffd0'))
}

/** The hedge witch: a tall pointed hat, long grey hair, a big nose and a smile, a shawl, stirring with a ladle. */
const drawWitch = (c) => {
  const dress = '#4e3466'
  const shawl = '#6a5a3a'
  // Long dress and shawl.
  c.polygon([[242, 200], [248, 134], [276, 134], [286, 200]], soft(dress))
  folds(c, [[[254, 150], [250, 198]], [[264, 150], [264, 198]], [[274, 150], [280, 198]]], tint(dress, -0.35))
  c.polygon([[244, 136], [262, 130], [280, 136], [276, 158], [262, 150], [248, 158]], soft(shawl))
  dots(c, [[250, 152], [256, 150], [268, 150], [274, 152]], '#8a7a52')
  // Ladle in the pot, held in both hands.
  c.line([250, 142], [210, 132], 3, soft('#7a5a3a'))
  c.ellipse(208, 132, 4, 3, soft('#7a7c84'))
  c.line([256, 140], [240, 140], 5, soft(dress))
  c.ellipse(238, 140, 3, 3, soft('#c8b090'))
  c.line([270, 140], [250, 146], 5, soft(dress))
  c.ellipse(248, 146, 3, 3, soft('#c8b090'))
  // Grey hair falling behind, the face, and the hat.
  c.polygon([[250, 112], [274, 112], [278, 140], [246, 140]], soft('#a8a4a0'))
  face(c, 262, 120, { rx: 7, ry: 8, skin: '#c8b090', wrinkles: true })
  c.polygon([[262, 121], [256, 128], [262, 127]], soft('#b89a7a'))
  stroke(c, [258, 130], [264, 129], '#6a3a2a')
  dots(c, [[265, 128]], '#6a3a2a')
  c.ellipse(262, 111, 20, 4, soft('#3a2450'))
  c.polygon([[250, 110], [258, 84], [270, 70], [264, 90], [274, 110]], soft('#3a2450'))
  c.rect(252, 104, 272, 107, soft('#7a5a2a'))
  c.rect(259, 104, 264, 107, soft('#d8b850'))
}

/**
 * herald: "A skeleton in a rotted tabard steps into the path and unrolls a scroll. The villain
 * challenges you to come and fight." Dusk on a road: the villain's castle on a far hill against
 * the red sky, and a skeleton herald in a torn red tabard holding up a long unrolled scroll.
 */
const herald = (c) => {
  const random = seeded(909)
  gradient(c, 0, 126, ['#221f40', '#3e2c56', '#6a3660', '#a04258', '#d8684e', '#f0a060'])
  cloudStreak(c, 80, 40, 70, 3, '#4a2c56', '#8a3c5a')
  cloudStreak(c, 290, 58, 60, 2, '#7a3458', '#c45850')
  // Far hills, and the villain's castle on one of them.
  const far = hills(c, { top: 110, amp: 8, seed: 51, color: '#5c3654', rim: '#7a4660', bottom: 130 })
  drawCastle(c, 300, Math.round(far(300)) + 2)
  hills(c, { top: 124, amp: 4, seed: 53, color: '#40283e', bottom: 136 })
  // Dusky grass on either side of the road.
  gradient(c, 130, 215, ['#4e4038', '#463a30', '#3e3228'], { solidPart: 0.5 })
  speckle(c, random, 0, 132, WIDTH, 215, ['#5a4c3e', '#36281e', '#6a4e3a'], 520)
  // The road, lit warm by the sunset, running back into the hills.
  fillPoly(c, [[186, 130], [204, 130], [316, 216], [76, 216]], '#8a6a4a')
  fillPoly(c, [[186, 130], [190, 130], [98, 216], [76, 216]], '#a8805a')
  speckle(c, random, 100, 150, 290, 215, ['#6e5238', '#b08a62'], 220, 2)
  for (let i = 0; i < 26; i++) tuft(c, Math.floor(random() * WIDTH), 140 + Math.floor(random() * 74), 4 + Math.floor(random() * 4), '#2e2418', '#6a5640')
  // A leaning signpost and a dead bush at the roadside.
  c.line([60, 196], [66, 140], 4, soft('#5a3e2a'))
  c.polygon([[52, 146], [86, 142], [92, 148], [86, 154], [54, 156]], soft('#7a5634'))
  deadTree(c, seeded(13), 340, 200, 16, -Math.PI / 2 + 0.3, 3, '#2a1e1a')
  drawSkeletonHerald(c)
}

/** The villain's castle far away: dark towers and walls, a red banner and one lit window. */
const drawCastle = (c, x, base) => {
  const wall = '#2e1c34'
  fillRect(c, x - 24, base - 16, x + 24, base, wall)
  ;[-24, -8, 8, 24].forEach((dx) => {
    fillRect(c, x + dx - 4, base - 28, x + dx + 4, base, wall)
    fillPoly(c, [[x + dx - 5, base - 28], [x + dx, base - 36], [x + dx + 5, base - 28]], wall)
  })
  fillRect(c, x - 3, base - 46, x + 3, base - 16, wall)
  fillPoly(c, [[x - 4, base - 46], [x, base - 56], [x + 4, base - 46]], wall)
  stroke(c, [x, base - 56], [x, base - 62], wall)
  fillPoly(c, [[x + 1, base - 62], [x + 9, base - 60], [x + 1, base - 58]], '#c8343a')
  dots(c, [[x - 8, base - 22], [x - 8, base - 21], [x + 8, base - 20]], '#ffb84a')
}

/** The skeleton herald: skull with glowing eyes, ribs showing through a torn red tabard, holding a long scroll. */
const drawSkeletonHerald = (c) => {
  const x = 200
  const feet = 200
  const tabard = '#8a2c2c'
  // Leg and foot bones.
  c.line([x - 6, feet - 44], [x - 9, feet - 2], 3, soft(BONE))
  c.line([x + 6, feet - 44], [x + 9, feet - 2], 3, soft(BONE))
  c.ellipse(x - 9, feet - 22, 3, 2.5, soft(BONE))
  c.ellipse(x + 9, feet - 22, 3, 2.5, soft(BONE))
  c.rect(x - 15, feet - 2, x - 7, feet, soft(BONE))
  c.rect(x + 7, feet - 2, x + 15, feet, soft(BONE))
  fillEllipse(c, x, feet + 1, 22, 3, '#2e2418')
  // Ribs and spine behind the tabard's open sides.
  ribcage(c, x, feet - 94, 6, 16)
  c.ellipse(x, feet - 48, 9, 5, soft(BONE))
  // The tabard: a red panel with a gold skull-and-crown, its hem torn in points.
  const hem = [[x + 10, feet - 40], [x + 7, feet - 34], [x + 3, feet - 42], [x, feet - 32], [x - 3, feet - 40], [x - 7, feet - 33], [x - 10, feet - 40]]
  c.polygon([[x - 10, feet - 97], [x + 10, feet - 97], ...hem], soft(tabard))
  folds(c, [[[x - 5, feet - 88], [x - 6, feet - 44]], [[x + 5, feet - 88], [x + 6, feet - 44]]], tint(tabard, -0.35))
  fillPoly(c, [[x - 5, feet - 74], [x - 6, feet - 82], [x - 2, feet - 78], [x, feet - 84], [x + 2, feet - 78], [x + 6, feet - 82], [x + 5, feet - 74]], '#d8a840')
  c.ellipse(x, feet - 69, 4.5, 4, soft('#d8a840'))
  dots(c, [[x - 2, feet - 69], [x + 2, feet - 69]], '#5a1c1c')
  fillEllipse(c, x + 5, feet - 56, 3, 4, '#3a1414')
  fillEllipse(c, x - 7, feet - 50, 2, 3, '#3a1414')
  // Shoulders; one arm holds the scroll up by its top roller, the other hangs bent at its side.
  c.ellipse(x - 14, feet - 94, 4, 3, soft(BONE))
  c.ellipse(x + 14, feet - 94, 4, 3, soft(BONE))
  drawScroll(c, x - 76, feet - 100, 44, 70)
  polyline(c, [[x - 15, feet - 92], [x - 24, feet - 88], [x - 30, feet - 97]], BONE)
  polyline(c, [[x - 15, feet - 91], [x - 24, feet - 87], [x - 30, feet - 96]], tint(BONE, -0.2))
  c.ellipse(x - 31, feet - 98, 3, 3, soft(BONE))
  c.line([x + 15, feet - 92], [x + 21, feet - 72], 3, soft(BONE))
  c.line([x + 21, feet - 72], [x + 19, feet - 56], 3, soft(BONE))
  c.ellipse(x + 19, feet - 54, 3, 3, soft(BONE))
  // The skull, with faint eye lights.
  stroke(c, [x, feet - 100], [x, feet - 96], BONE)
  skull(c, x, feet - 110, 10, { eyeGlow: '#ff8a5a' })
  glow(c, x, feet - 108, 12, '#ff9a6a', 0.25)
}

/** An unrolled scroll: a parchment sheet with lines of writing, rolled ends and a red wax seal. */
const drawScroll = (c, x, top, width, height) => {
  c.rect(x, top + 4, x + width, top + height, { base: '#e8d8a8', light: '#f6ecc8', shade: '#c4ae7a', edge: '#8a7448' })
  for (let y = top + 12; y < top + height - 12; y += 5) {
    const end = x + width - 6 - ((y * 7) % 12)
    for (let px = x + 5; px < end; px += 4) stroke(c, [px, y], [px + 2, y], '#5a4a32')
  }
  ;[top + 2, top + height].forEach((y) => c.rect(x - 3, y - 2, x + width + 3, y + 3, soft('#d0b882')))
  c.ellipse(x + width - 8, top + height - 8, 4, 4, soft('#b82a2a'))
}

/**
 * hermit: "A hermit who once trained the kings offers to teach you one thing before nightfall."
 * Dusk high in the mountains: snowy peaks lit pink, a stone hut with smoke, a campfire, and the
 * old hermit with a long white beard and a staff, a practice sword stuck in the ground and his goat.
 */
const hermit = (c) => {
  const random = seeded(1010)
  gradient(c, 0, 156, ['#262848', '#3e3a64', '#644a74', '#9a5c78', '#d47e74', '#f0aa72'])
  cloudStreak(c, 260, 26, 60, 2, '#4a3e6a', '#8a5a7a')
  cloudStreak(c, 70, 52, 50, 2, '#7a4e74', '#c4707a')
  // Far peaks, then nearer ones.
  peak(c, { x: 60, top: 54, base: 140, halfWidth: 70, lit: '#9a7090', dark: '#6e5076', snow: '#f4d0d0', snowShade: '#c8a0b4', seed: 1 })
  peak(c, { x: 170, top: 30, base: 140, halfWidth: 90, lit: '#a07494', dark: '#70527a', snow: '#fadcd4', snowShade: '#caa2b8', seed: 2 })
  peak(c, { x: 300, top: 46, base: 140, halfWidth: 80, lit: '#9a7090', dark: '#6e5076', snow: '#f4d0d0', snowShade: '#c8a0b4', seed: 3 })
  haze(c, 0, 100, WIDTH - 1, 145, '#d88a84', (x, y) => (y - 100) / 70)
  peak(c, { x: 110, top: 92, base: 160, halfWidth: 70, lit: '#7a5a6e', dark: '#52405a', seed: 4 })
  peak(c, { x: 340, top: 100, base: 160, halfWidth: 66, lit: '#7a5a6e', dark: '#52405a', seed: 5 })
  // The high ledge they stand on: rock with patches of hardy grass.
  fillPoly(c, [[0, 150], [80, 144], [180, 150], [280, 146], [384, 152], [384, 216], [0, 216]], '#5e4e4a')
  fillPoly(c, [[0, 150], [80, 144], [180, 150], [280, 146], [384, 152], [384, 156], [280, 150], [180, 154], [80, 148], [0, 154]], '#8a7068')
  speckle(c, random, 0, 154, WIDTH, 215, ['#4a3c3a', '#76625a', '#6a7a4a'], 520)
  for (let i = 0; i < 30; i++) tuft(c, Math.floor(random() * WIDTH), 156 + Math.floor(random() * 58), 4 + Math.floor(random() * 3), '#4e5a34', '#8a9a5a')
  ;[[150, 204, 10], [340, 196, 8], [20, 206, 12]].forEach(([x, y, r]) => c.ellipse(x, y, r, r * 0.6, soft('#6e5e58')))
  drawHut(c, random, 58, 160)
  drawCampfire(c, random, 268, 186)
  drawHermit(c)
  drawGoat(c, 336, 190)
  // A wooden practice sword stuck in the ground by the fire.
  c.polygon([[224, 172], [230, 172], [228, 198], [226, 198]], soft('#b08a56'))
  c.rect(219, 169, 235, 172, soft('#7a5a34'))
  c.rect(226, 160, 228, 168, soft('#6a4a2c'))
  c.ellipse(227, 158, 2.5, 2.5, soft('#7a5a34'))
}

/** The hermit's stone hut: rough stones, a thatched roof, a lit doorway and smoke from the chimney. */
const drawHut = (c, random, x, base) => {
  c.rect(x - 34, base - 34, x + 34, base, soft('#7a6e68'))
  for (let y = base - 30; y < base; y += 6) {
    for (let px = x - 32 + ((y / 6) % 2) * 4; px < x + 32; px += 8) c.ellipse(px, y, 3.5, 2.5, soft(tint('#8a7e76', (random() - 0.5) * 0.2)))
  }
  c.rect(x - 8, base - 22, x + 6, base, soft('#2a1e1a'))
  fillRect(c, x - 6, base - 20, x + 4, base, '#e0a050')
  glow(c, x - 1, base - 10, 18, '#ffb050', 0.35)
  c.rect(x + 18, base - 58, x + 26, base - 34, soft('#6a5e58'))
  c.polygon([[x - 44, base - 32], [x, base - 62], [x + 44, base - 32]], soft('#a88a50'))
  for (let k = 0; k < 6; k++) stroke(c, [x - 40 + k * 15, base - 33], [x - 2 + k * 2, base - 60], '#8a6e3a')
  haze(c, x + 10, 40, x + 50, base - 58, '#c8b8c8', (px, py) => {
    const sway = x + 22 + (base - 58 - py) * 0.3 + Math.sin(py * 0.15) * 4
    return Math.abs(px - sway) < 3 + (base - 58 - py) * 0.08 ? 0.55 : 0
  })
}

/** A campfire: a ring of stones, crossed logs and flames, with warm light around it. */
const drawCampfire = (c, random, x, base) => {
  glow(c, x, base - 8, 60, '#ffa04a', 0.45)
  ;[-14, -8, 0, 8, 14].forEach((dx) => c.ellipse(x + dx, base + (Math.abs(dx) < 10 ? 2 : 0), 4, 3, soft('#6e6460')))
  c.line([x - 12, base], [x + 10, base - 6], 4, soft('#6a4a30'))
  c.line([x - 10, base - 6], [x + 12, base], 4, soft('#5a3e28'))
  flames(c, x, base - 2, 22, 20, random)
}

/** The hermit: an old man in a brown robe with a rope belt, a long white beard, a bald head and a tall staff. */
const drawHermit = (c) => {
  const x = 182
  const feet = 196
  const robe = '#6e4c34'
  fillEllipse(c, x + 6, feet + 1, 22, 3, '#3a2e2c')
  // Staff in his right hand (on our left), topped with a carved ring.
  c.line([x - 22, feet], [x - 26, feet - 104], 3, soft('#8a6440'))
  c.ellipse(x - 26, feet - 108, 5, 5, soft('#8a6440'))
  fillEllipse(c, x - 26, feet - 108, 2, 2, '#9a5c78')
  // The robe, wider at the hem, with folds and a rope belt.
  c.polygon([[x - 20, feet], [x - 14, feet - 70], [x - 8, feet - 78], [x + 8, feet - 78], [x + 14, feet - 70], [x + 22, feet]], soft(robe))
  folds(c, [[[x - 8, feet - 50], [x - 13, feet - 2]], [[x, feet - 50], [x, feet - 2]], [[x + 8, feet - 50], [x + 14, feet - 2]]], tint(robe, -0.35))
  stroke(c, [x - 14, feet - 52], [x + 14, feet - 52], '#c8b07a')
  stroke(c, [x - 14, feet - 51], [x + 14, feet - 51], '#8a7448')
  polyline(c, [[x + 6, feet - 51], [x + 8, feet - 38], [x + 6, feet - 32]], '#c8b07a')
  c.rect(x - 12, feet - 2, x - 4, feet, soft('#3a2a1e'))
  c.rect(x + 4, feet - 2, x + 12, feet, soft('#3a2a1e'))
  // Arms: one gripping the staff, one held out, open-handed, as he offers to teach.
  c.line([x - 12, feet - 72], [x - 24, feet - 56], 6, soft(robe))
  c.ellipse(x - 25, feet - 56, 3.5, 3.5, soft(SKIN_OLD))
  c.line([x + 12, feet - 72], [x + 26, feet - 58], 6, soft(robe))
  c.ellipse(x + 28, feet - 57, 3.5, 3, soft(SKIN_OLD))
  // Head: bald on top with a ring of white hair, bushy brows and a long beard down to his belt.
  c.ellipse(x - 7, feet - 90, 3, 4, soft('#e8e8e8'))
  c.ellipse(x + 7, feet - 90, 3, 4, soft('#e8e8e8'))
  face(c, x, feet - 92, { rx: 7, ry: 8, wrinkles: true })
  stroke(c, [x - 5, feet - 94], [x - 1, feet - 93], '#f0f0f0')
  stroke(c, [x + 1, feet - 93], [x + 5, feet - 94], '#f0f0f0')
  c.polygon([[x - 7, feet - 88], [x + 7, feet - 88], [x + 6, feet - 70], [x + 2, feet - 56], [x, feet - 52], [x - 3, feet - 58], [x - 6, feet - 70]], soft('#eceae4'))
  folds(c, [[[x - 2, feet - 84], [x - 2, feet - 62]], [[x + 3, feet - 84], [x + 2, feet - 64]]], '#c4c0b8')
  stroke(c, [x - 3, feet - 86], [x + 3, feet - 86], '#8a6a5a')
}

/** The hermit's goat: a white body on thin legs, a little beard and curved horns. */
const drawGoat = (c, x, feet) => {
  fillEllipse(c, x, feet + 1, 18, 2.5, '#3a2e2c')
  ;[-10, -5, 6, 11].forEach((dx) => c.line([x + dx, feet - 12], [x + dx, feet], 2, soft('#d8d4cc')))
  c.ellipse(x, feet - 16, 15, 8, soft('#ecebe6'))
  c.line([x - 11, feet - 18], [x - 15, feet - 24], 6, soft('#ecebe6'))
  c.ellipse(x - 19, feet - 25, 6, 4, soft('#ecebe6'))
  polyline(c, [[x - 17, feet - 28], [x - 13, feet - 33], [x - 9, feet - 31]], '#8a7a60')
  polyline(c, [[x - 19, feet - 28], [x - 16, feet - 34], [x - 11, feet - 33]], '#a8987a')
  dots(c, [[x - 20, feet - 26]], '#2a2018')
  dots(c, [[x - 15, feet - 27], [x - 14, feet - 27]], '#c8c4bc')
  polyline(c, [[x - 23, feet - 22], [x - 23, feet - 18]], '#c8c4bc')
  dots(c, [[x + 14, feet - 19], [x + 15, feet - 20]], '#c8c4bc')
}

/** Every scene in this group, by the image name events.json uses. */
export const SCENES = {
  ferry,
  fog,
  forge,
  frost_altar: frostAltar,
  frozen_lake: frozenLake,
  ghost_ship: ghostShip,
  gravedigger,
  hedge_witch: hedgeWitch,
  herald,
  hermit,
}
