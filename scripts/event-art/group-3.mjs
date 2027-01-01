/**
 * Quest event pictures, group 3 (drawn by scripts/draw-event-art.mjs into public/art/events/):
 * knight_grave, merchant, mine, orchard, pilgrims, pitfighter, rockslide, shrine,
 * singing_graves and sleeping_giant.
 *
 * Each picture is 384 x 216 pixel art with light from the top left. A scene is painted back to
 * front, like a stage: the sky first, then far hills, then the ground, then props and figures.
 * The helpers at the top (skies, ridges, glows, grass, people) are shared by this group's scenes.
 *
 * "Dithering" below means mixing two colours in a checker-like pattern so a gradient looks
 * smooth while every pixel is still one solid colour (the classic pixel-art trick).
 */
import { material, tint } from '../pixel-canvas.mjs'
import { HEIGHT, WIDTH } from './pieces.mjs'

// ---------------------------------------------------------------------------
// Small tools: seeded dice, colour mixing, dithering
// ---------------------------------------------------------------------------

/** Seeded dice (mulberry32): the same seed always gives the same picture. Returns numbers 0..1. */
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

/** A whole number between low and high (inclusive) from the dice. */
const between = (rand, low, high) => Math.floor(low + rand() * (high - low + 1))

/** The red, green and blue (0-255) of '#rrggbb'. */
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** A colour part way (t = 0..1) from colour a to colour b. */
const mix = (a, b, t) => {
  const [ca, cb] = [channels(a), channels(b)]
  return `#${ca.map((v, i) => Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

/** The colour already painted at a pixel (black if nothing is there yet). */
const colorAt = (c, x, y) => c.pixels[y]?.[x] ?? '#000000'

/** Mixes a colour into the pixel that's already there (for glows, mist and light shafts). */
const blend = (c, x, y, hex, t) => {
  if (x < 0 || y < 0 || x >= c.width || y >= c.height || t <= 0) return
  c.set(x, y, mix(colorAt(c, x, y), hex, Math.min(1, t)))
}

/** The 4 x 4 "Bayer" pattern: a fixed threshold per pixel that makes dithering look even. */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]
const threshold = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16

/** Shape options: FLAT = one colour with no edge line; SOFT = shaded but with no edge line. */
const FLAT = { edge: false, flat: true }
const SOFT = { edge: false }

/** A shaded material for a colour (light, base, shade and edge, see pixel-canvas.mjs). */
const mat = (hex) => material(hex)

// ---------------------------------------------------------------------------
// Skies and light
// ---------------------------------------------------------------------------

/**
 * A sky (or any vertical gradient) from y0 to y1 through the colours, top to bottom.
 * Each colour stays solid for a while, then dithers into the next: layered bands.
 */
const gradient = (c, colors, y0, y1, x0 = 0, x1 = WIDTH - 1) => {
  for (let y = y0; y < y1; y++) {
    const p = ((y - y0) / Math.max(1, y1 - y0 - 1)) * (colors.length - 1)
    const i = Math.min(colors.length - 2, Math.floor(p))
    const f = Math.min(1, Math.max(0, (p - i - 0.5) / 0.5))
    for (let x = x0; x <= x1; x++) c.set(x, y, f > threshold(x, y) ? colors[i + 1] : colors[i])
  }
}

/** A soft round light: strongest in the middle, fading out in dithered steps. */
const glow = (c, cx, cy, r, hex, strength = 0.6) => {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, (y - cy) * 1.1) / r
      if (d >= 1) continue
      const t = strength * (1 - d) ** 2
      const stepped = Math.floor(t * 6 + threshold(x, y)) / 6
      blend(c, x, y, hex, stepped)
    }
  }
}

/** A pinch of stars over the top of the sky; a few big ones get a cross-shaped twinkle. */
const stars = (c, rand, count, bottom, colors = ['#ffffff', '#c8d4ff', '#fff2c0']) => {
  for (let i = 0; i < count; i++) {
    const x = between(rand, 0, WIDTH - 1)
    const y = between(rand, 0, bottom)
    const color = colors[i % colors.length]
    c.set(x, y, rand() < 0.5 ? color : mix(color, colorAt(c, x, y), 0.5))
    if (i % 17 === 0) c.dots([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], mix(color, colorAt(c, x, y - 2), 0.5))
  }
}

/** A round moon with its glow and a few grey "seas" on its face. */
const moon = (c, cx, cy, r, hex = '#f1edcf', haze = '#8fa0e0') => {
  glow(c, cx, cy, r * 3.2, haze, 0.35)
  c.ellipse(cx, cy, r, r, mat(hex), SOFT)
  const sea = tint(hex, -0.12)
  c.ellipse(cx + r * 0.25, cy + r * 0.1, r * 0.3, r * 0.22, mat(sea), FLAT)
  c.ellipse(cx - r * 0.3, cy - r * 0.3, r * 0.18, r * 0.15, mat(sea), FLAT)
  c.ellipse(cx + r * 0.05, cy + r * 0.55, r * 0.2, r * 0.12, mat(sea), FLAT)
}

/** A fluffy cloud: a row of round puffs, light on top and shaded underneath. */
const cloud = (c, x, y, width, hex = '#f4f7fb') => {
  const puffs = Math.max(3, Math.round(width / 14))
  const under = tint(hex, -0.14)
  c.ellipse(x + width / 2, y + 5, width / 2, 6, mat(under), FLAT)
  for (let i = 0; i < puffs; i++) {
    const px = x + (i + 0.5) * (width / puffs)
    const rise = Math.sin((i / (puffs - 1)) * Math.PI) * 6
    c.ellipse(px, y - rise, width / puffs, 6 + rise * 0.6, mat(hex), SOFT)
  }
  c.rect(x + 4, y + 6, x + width - 4, y + 8, mat(under), FLAT)
}

/** Paints a lighter diagonal band (sunlight through leaves or a window) over what's there. */
const lightShaft = (c, topX, width, slant, hex, strength = 0.18) => {
  for (let y = 0; y < HEIGHT; y++) {
    const left = topX + y * slant
    for (let x = Math.floor(left); x < left + width; x++) {
      const edge = Math.min(x - left, left + width - x) / (width / 2)
      blend(c, x, y, hex, Math.floor((strength * Math.min(1, edge * 2)) * 8 + threshold(x, y)) / 8)
    }
  }
}

/** Mist: a band of see-through colour that fades at its top and bottom. */
const mist = (c, y, height, hex, strength = 0.35) => {
  for (let yy = y - height; yy <= y + height; yy++) {
    const t = strength * (1 - Math.abs(yy - y) / height)
    for (let x = 0; x < WIDTH; x++) {
      const wave = 0.75 + 0.25 * Math.sin(x * 0.05 + yy * 0.3)
      blend(c, x, yy, hex, Math.floor(t * wave * 6 + threshold(x, yy)) / 6)
    }
  }
}

/**
 * Shadow on the side away from the top-left light: blends a dark colour over a box, stronger
 * toward its right, only where inside(x, y) holds. Makes a big shape (a hill, a cliff) look round.
 */
const shadeAway = (c, area, hex, strength, inside = () => true) => {
  for (let y = area.y0; y <= area.y1; y++) {
    for (let x = area.x0; x <= area.x1; x++) {
      if (!inside(x, y)) continue
      const t = strength * Math.max(0, (x - area.x0) / (area.x1 - area.x0) - 0.35) / 0.65
      blend(c, x, y, hex, Math.floor(t * 5 + threshold(x, y)) / 5)
    }
  }
}

// ---------------------------------------------------------------------------
// Land: ridges, fields, grass and stones
// ---------------------------------------------------------------------------

/** A wavy skyline (hills or mountains): a function giving the top y at each x. */
const ridge = (seed, base, amp, waves = [[0.012, 1], [0.029, 0.5], [0.071, 0.2]]) => {
  const rand = seeded(seed)
  const phases = waves.map(() => rand() * Math.PI * 2)
  return (x) => base - amp * waves.reduce((sum, [freq, weight], i) => sum + weight * Math.sin(x * freq + phases[i]), 0)
}

/**
 * Fills everything under a skyline with a colour. The slopes that face the top-left light get a
 * lighter rim, the others a darker one, so the hills read as rounded.
 */
const fillRidge = (c, topAt, hex, bottom = HEIGHT) => {
  const m = mat(hex)
  for (let x = 0; x < WIDTH; x++) {
    const top = Math.round(topAt(x))
    const facingLight = topAt(x + 1) < topAt(x)
    for (let y = Math.max(0, top); y < bottom; y++) {
      const rim = y - top
      c.set(x, y, rim === 0 ? (facingLight ? m.light : m.shade) : rim === 1 && facingLight ? m.light : m.base)
    }
  }
}

/** A test for "is this pixel inside the polygon?" (the even-odd rule), for textures clipped to a shape. */
const insideOf = (points) => (x, y) => {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** The box around a polygon's points (for the shading and texture helpers). */
const boundsOf = (points) => ({
  x0: Math.floor(Math.min(...points.map((p) => p[0]))),
  y0: Math.floor(Math.min(...points.map((p) => p[1]))),
  x1: Math.ceil(Math.max(...points.map((p) => p[0]))),
  y1: Math.ceil(Math.max(...points.map((p) => p[1]))),
})

/** A tuft of grass: a few one-pixel blades, the left blade lit. */
const tuft = (c, x, y, light, dark) => {
  c.dots([[x, y], [x, y - 1], [x - 1, y - 2], [x + 2, y], [x + 2, y - 1], [x + 3, y - 2]], dark)
  c.dots([[x + 1, y], [x + 1, y - 1], [x + 1, y - 2], [x + 1, y - 3]], light)
}

/** Scatters grass tufts over a box; tufts lower down (nearer) are drawn bigger-looking by being denser. */
const grass = (c, rand, count, box, light, dark) => {
  for (let i = 0; i < count; i++) {
    const y = between(rand, box.y0, box.y1)
    tuft(c, between(rand, box.x0, box.x1), y, light, dark)
  }
}

/** Speckles: single pixels of a colour scattered over a box where inside(x, y) is true (texture). */
const speckle = (c, rand, count, box, hex, inside = () => true) => {
  for (let i = 0; i < count; i++) {
    const x = between(rand, box.x0, box.x1)
    const y = between(rand, box.y0, box.y1)
    if (inside(x, y)) c.set(x, y, hex)
  }
}

/** A stone (boulder, cobble or rubble): a shaded lump with a crack and a lit chip. */
const stone = (c, x, y, rx, ry, hex) => {
  const m = mat(hex)
  c.ellipse(x, y, rx, ry, m)
  if (rx > 4) c.dots([[Math.round(x - rx * 0.4), Math.round(y - ry * 0.45)], [Math.round(x - rx * 0.4) + 1, Math.round(y - ry * 0.45)]], tint(m.light, 0.3))
  if (rx > 6) c.line([x + rx * 0.1, y - ry * 0.2], [x + rx * 0.45, y + ry * 0.3], 1, mat(m.edge), FLAT)
}

/** A heap of stones in a dome, biggest at the bottom (a cairn, rubble or a rockfall). */
const stonePile = (c, rand, cx, bottom, width, height, colors) => {
  const rows = Math.max(2, Math.round(height / 8))
  for (let row = 0; row < rows; row++) {
    const rowWidth = width * Math.sqrt(1 - row / rows)
    const count = Math.max(1, Math.round(rowWidth / 10))
    const y = bottom - row * (height / rows) - 4
    for (let i = 0; i < count; i++) {
      const x = cx - rowWidth / 2 + (i + 0.5) * (rowWidth / count) + (rand() - 0.5) * 4
      const r = 5 + rand() * 3 - row * 0.3
      stone(c, x, y, r, r * 0.8, colors[between(rand, 0, colors.length - 1)])
    }
  }
}

/** A road running from a narrow far end down to a wide near end, with ruts and pebbles. */
const road = (c, rand, far, near, hex) => {
  const [farLeft, farRight, farY] = far
  const [nearLeft, nearRight, nearY] = near
  c.polygon([[farLeft, farY], [farRight, farY], [nearRight, nearY], [nearLeft, nearY]], mat(hex), FLAT)
  const along = (t, side) => [farLeft + (nearLeft - farLeft) * t + side * (farRight - farLeft + (nearRight - nearLeft - farRight + farLeft) * t), farY + (nearY - farY) * t]
  for (const side of [0.3, 0.7]) c.line(along(0, side), along(1, side), 2, mat(tint(hex, -0.12)), FLAT)
  for (let i = 0; i < 70; i++) {
    const t = rand() ** 0.7
    const [x, y] = along(t, 0.05 + rand() * 0.9)
    c.dots([[Math.round(x), Math.round(y)]], rand() < 0.5 ? tint(hex, 0.18) : tint(hex, -0.2))
  }
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

/** A hand: a small round of skin. */
const hand = (c, [x, y], skin, size = 2.2) => c.ellipse(x, y, size, size, mat(skin), SOFT)

/**
 * A face on a head centred at (cx, cy): eyes, brows and a mouth, turned toward `facing` (-1 left,
 * 1 right, 0 straight on). mood picks the mouth: 'calm', 'shout' (open), 'worried'. s is the
 * head's scale; features are drawn in whole pixels, a little bigger on a bigger head.
 */
const face = (c, cx, cy, skin, facing = 0, mood = 'calm', hair = '#3a2a1e', s = 1) => {
  const k = Math.max(1, Math.round(s))
  const ex = Math.round(cx + facing * 1.5 * s)
  const ey = Math.round(cy)
  const gap = Math.round(2.2 * s)
  const px = (x, y, w, h, color) => c.rect(x, y, x + w - 1, y + h - 1, mat(color), FLAT)
  for (const side of [-1, 1]) {
    const x = side < 0 ? ex - gap - k : ex + gap
    px(x, ey, k, 2 * k, '#1a1420') // eye
    px(x - (side < 0 ? 1 : 0), ey - 2 * k, k + 1, k, tint(hair, -0.2)) // brow
    px(x, ey + 2 * k, k, k, tint(skin, 0.12)) // cheek
  }
  px(Math.round(cx + facing * 3 * s), ey + 2 * k, k, k, tint(skin, -0.25)) // the nose's shadow side
  const my = ey + Math.round(3.5 * s)
  if (mood === 'shout') px(ex - 2 * k, my, 4 * k, 3 * k, '#5a1820')
  else if (mood === 'worried') {
    px(ex - 2 * k, my + k, k, k, tint(skin, -0.45))
    px(ex - k, my, 2 * k, k, tint(skin, -0.45))
    px(ex + k, my + k, k, k, tint(skin, -0.45))
  } else px(ex - k, my, 2 * k, k, tint(skin, -0.45))
}

/** A box between two corner points (used where a figure is scaled, so its corners are worked out). */
const box = (c, [xa, ya], [xb, yb], m, options) => c.rect(Math.round(Math.min(xa, xb)), Math.round(Math.min(ya, yb)), Math.round(Math.max(xa, xb)), Math.round(Math.max(ya, yb)), m, options)

/**
 * A standing person about 46 pixels tall (times look.scale), feet at (x, y). look holds the
 * colours (skin, hair, shirt, pants, boots, optional hat and belt) and pose holds where the
 * hands go, as [right, up] offsets from the feet at scale 1 (right means toward `facing`).
 */
const person = (c, x, y, look, pose = {}) => {
  const facing = look.facing ?? 1
  const s = look.scale ?? 1
  const at = (dx, up) => [x + dx * s * facing, y - up * s]
  const shirt = mat(look.shirt)
  const { frontHand = [7, 17], backHand = [-7, 17], mood = 'calm' } = pose
  // The arm behind the body goes first, so the body covers its top.
  c.line(at(-6, 31), at(...backHand), 4 * s, mat(tint(look.shirt, -0.15)))
  hand(c, at(...backHand), tint(look.skin, -0.1), 2.2 * s)
  // Legs and boots.
  c.line(at(-3, 18), at(-3.5, 4), 5 * s, mat(look.pants))
  c.line(at(3, 18), at(3.5, 4), 5 * s, mat(look.pants))
  box(c, at(-6, 4), at(-1, 0), mat(look.boots))
  box(c, at(1, 4), at(6.5, 0), mat(look.boots))
  // Body: a tunic that flares a little at the hem, with folds and a belt.
  c.polygon([at(-7, 33), at(7, 33), at(8, 14), at(-8, 14)], shirt)
  c.line(at(-2, 30), at(-3, 15), Math.max(1, s * 0.8), mat(shirt.shade), FLAT)
  c.line(at(3, 28), at(4, 15), Math.max(1, s * 0.8), mat(shirt.shade), FLAT)
  box(c, at(-7.5, 21), at(7.5, 19), mat(look.belt ?? '#4a3020'))
  box(c, at(-0.5, 20.5), at(0.5, 19.5), mat('#d8b850'), FLAT)
  // The arm in front.
  c.line(at(6, 31), at(...frontHand), 4 * s, shirt)
  hand(c, at(...frontHand), look.skin, 2.2 * s)
  // Neck, head, hair and face.
  box(c, at(-2, 36), at(2, 33), mat(tint(look.skin, -0.15)), FLAT)
  const [hx, hy] = at(0, 40)
  c.ellipse(hx, hy, 5.5 * s, 6 * s, mat(look.skin))
  c.paint(
    (px, py) => ((px - hx) / (6 * s)) ** 2 + ((py - hy + s) / (6.5 * s)) ** 2 <= 1 && (py < hy - 2 * s || (px - hx) * facing < -2.5 * s),
    { x0: hx - 7 * s, y0: hy - 8 * s, x1: hx + 7 * s, y1: hy + 6 * s },
    mat(look.hair),
  )
  face(c, hx, hy, look.skin, facing, mood, look.hair, s)
  if (look.hat) {
    const [bx, by] = at(0, 45)
    c.ellipse(bx, by, 9 * s, 2.2 * s, mat(look.hat))
    c.polygon([at(-5, 45), at(-4, 51), at(4, 51), at(5, 45)], mat(look.hat))
    box(c, at(-5, 47), at(5, 46), mat(tint(look.hat, -0.3)), FLAT)
  }
}

/** Sweat drops beside a head: little light-blue tears with a white shine. */
const sweat = (c, x, y) => {
  for (const [dx, dy] of [[0, 0], [5, 5], [-3, 8]]) {
    c.dots([[x + dx, y + dy], [x + dx, y + dy + 1], [x + dx - 1, y + dy + 2], [x + dx + 1, y + dy + 2], [x + dx, y + dy + 2], [x + dx, y + dy + 3]], '#9fd8ff')
    c.dots([[x + dx, y + dy + 1]], '#ffffff')
  }
}

// ---------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------

/** A sword stands in a cairn on a moonlit hill above the road, with a worn plaque. */
const knightGrave = (c) => {
  const rand = seeded(301)
  gradient(c, ['#060920', '#0b1132', '#141d52', '#222c68', '#343c7a', '#4a4a86'], 0, 150)
  stars(c, rand, 150, 120)
  moon(c, 58, 36, 14)
  fillRidge(c, ridge(31, 124, 9), '#1e2454')
  fillRidge(c, ridge(32, 140, 7), '#161c44')
  // The knight's hill, a rounded mound in the middle, lit from the moon on the left.
  const hill = (x) => Math.min(HEIGHT, 102 + ((x - 196) / 120) ** 2 * 46)
  fillRidge(c, hill, '#1f3048')
  speckle(c, rand, 500, { x0: 0, y0: 100, x1: WIDTH - 1, y1: HEIGHT - 1 }, '#2a3e58', (x, y) => y > hill(x) + 2)
  shadeAway(c, { x0: 60, y0: 100, x1: 383, y1: 190 }, '#04060f', 0.85, (x, y) => y > hill(x) + 1)
  grass(c, rand, 70, { x0: 40, y0: 112, x1: 350, y1: 180 }, '#38546e', '#141f33')
  // The road at the bottom, winding past the hill.
  c.polygon([[0, 186], [120, 180], [260, 184], [384, 176], [384, 206], [250, 214], [110, 210], [0, 216]], mat('#4c4a62'), FLAT)
  speckle(c, rand, 220, { x0: 0, y0: 178, x1: 383, y1: 215 }, '#605e78', (x, y) => y > 184 + (x > 250 ? -6 : 0))
  speckle(c, rand, 160, { x0: 0, y0: 178, x1: 383, y1: 215 }, '#383650', (x, y) => y > 186)
  // The cairn of stones the sword stands in.
  glow(c, 196, 70, 58, '#7fa6ff', 0.4)
  stonePile(c, rand, 196, 112, 82, 26, ['#5c6680', '#4e5872', '#68728c', '#566078'])
  // The sword: pommel, grip, crossguard and a blade sunk into the stones.
  const steel = mat('#bcc8e2')
  c.polygon([[192, 52], [200, 52], [199, 94], [196, 100], [193, 94]], steel)
  c.line([196, 55], [196, 92], 1, mat('#e8f0ff'), FLAT)
  c.rect(181, 47, 211, 51, mat('#b0903a'))
  c.ellipse(181, 49, 3, 3, mat('#c8a448'))
  c.ellipse(211, 49, 3, 3, mat('#c8a448'))
  c.rect(193, 31, 199, 46, mat('#5a3a26'))
  for (let y = 33; y < 46; y += 3) c.line([193, y], [199, y + 1], 1, mat('#3a2418'), FLAT)
  c.ellipse(196, 28, 4, 4, mat('#c8a448'))
  c.dots([[195, 27]], '#fff4c8')
  stonePile(c, rand, 196, 114, 40, 8, ['#606a84', '#56607a']) // stones in front hide where the blade goes in
  // The plaque leaning against the cairn, its letters worn to scratches.
  c.polygon([[218, 102], [252, 99], [254, 120], [220, 123]], mat('#6a6e80'))
  for (const row of [106, 110, 114]) c.line([224, row], [246 - (row % 7), row - 1], 1, mat('#3e4254'), FLAT)
  speckle(c, rand, 18, { x0: 220, y0: 101, x1: 252, y1: 121 }, '#4a7a52') // moss
  // Moonlit flowers and wisps around the grave.
  c.dots([[150, 116], [164, 121], [232, 126], [250, 118], [140, 124]], '#c8d8ff')
  glow(c, 120, 92, 6, '#a8c8ff', 0.7)
  glow(c, 268, 84, 5, '#a8c8ff', 0.7)
}

/** A merchant's cart sunk to the axles in a muddy road; the merchant waves, sweating. */
const merchant = (c) => {
  const rand = seeded(302)
  gradient(c, ['#4f86c0', '#6a9cd2', '#8ab4e0', '#acc9e8', '#cfe0ee'], 0, 116)
  cloud(c, 40, 26, 70)
  cloud(c, 250, 18, 90)
  cloud(c, 170, 50, 46, '#eef2f8')
  fillRidge(c, ridge(21, 100, 8), '#8aa6bc')
  fillRidge(c, ridge(22, 112, 6), '#6a9a6e')
  fillRidge(c, ridge(23, 120, 4, [[0.08, 1], [0.21, 0.4]]), '#3e6e48') // a treeline
  gradient(c, ['#76a650', '#6a9a46', '#5c8c3e', '#4e7e36'], 124, HEIGHT)
  grass(c, rand, 160, { x0: 0, y0: 128, x1: 383, y1: 214 }, '#94c066', '#3e6a2c')
  road(c, rand, [176, 204, 124], [40, 344, 216], '#a6825a')
  // The mud hole the cart is stuck in: dark wet earth, ruts leading in, puddles mirroring the sky.
  const mudEdge = (x) => 22 + 3 * Math.sin(x * 0.09) + 2 * Math.sin(x * 0.23)
  const inMud = (x, y) => ((x - 186) / 132) ** 2 + ((y - 182) / mudEdge(x)) ** 2 < 1
  c.paint(inMud, { x0: 50, y0: 150, x1: 320, y1: 210 }, mat('#5e4129'), FLAT)
  c.paint((x, y) => inMud(x, y) && !inMud(x, y - 3), { x0: 50, y0: 150, x1: 320, y1: 210 }, mat('#3e2a1a'), FLAT)
  speckle(c, rand, 260, { x0: 50, y0: 156, x1: 320, y1: 208 }, '#755234', inMud)
  speckle(c, rand, 160, { x0: 50, y0: 156, x1: 320, y1: 208 }, '#4a3220', inMud)
  c.ellipse(104, 194, 22, 4, mat('#5a4430'), FLAT)
  c.ellipse(104, 193, 19, 3, mat('#a4c2de'), FLAT)
  c.ellipse(270, 197, 16, 3, mat('#5a4430'), FLAT)
  c.ellipse(270, 196, 13, 2, mat('#a4c2de'), FLAT)
  c.line([92, 192], [100, 192], 1, mat('#eef6fc'), FLAT)
  c.line([262, 195], [268, 195], 1, mat('#eef6fc'), FLAT)
  // The cart: back wheel, bed with plank lines, front wheel, shafts and the load.
  const wheel = (cx) => {
    c.ellipse(cx, 172, 20, 20, mat('#6a4428'))
    c.ellipse(cx, 172, 15, 15, mat('#3e2818'), FLAT)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI
      c.line([cx - Math.cos(a) * 15, 172 - Math.sin(a) * 15], [cx + Math.cos(a) * 15, 172 + Math.sin(a) * 15], 2, mat('#7a5232'), FLAT)
    }
    c.ellipse(cx, 172, 4, 4, mat('#8a8a90'))
  }
  wheel(132)
  c.rect(98, 132, 262, 164, mat('#8a5a32'))
  for (const y of [140, 148, 156]) c.line([100, y], [260, y], 1, mat('#5e3a20'), FLAT)
  for (const x of [104, 180, 256]) c.rect(x - 2, 132, x + 2, 164, mat('#6e4426'))
  c.dots([[104, 136], [180, 136], [256, 136], [104, 160], [180, 160], [256, 160]], '#c8c8d0') // nails
  c.line([260, 156], [322, 150], 4, mat('#7a5030'))
  c.line([260, 162], [326, 160], 4, mat('#6e4628'))
  wheel(228)
  // The load: crates, a barrel and grain sacks.
  c.rect(108, 100, 148, 131, mat('#c09a62'))
  c.line([108, 100], [148, 131], 2, mat('#8e6a3a'), FLAT)
  c.line([148, 100], [108, 131], 2, mat('#8e6a3a'), FLAT)
  c.rect(152, 110, 182, 131, mat('#b48a52'))
  c.ellipse(208, 118, 14, 14, mat('#8a5a34'))
  for (const y of [110, 126]) c.line([195, y], [221, y], 2, mat('#5a5a60'), FLAT)
  c.ellipse(240, 122, 16, 10, mat('#d8c294'))
  c.ellipse(232, 108, 12, 8, mat('#ccb684'))
  c.line([226, 102], [236, 100], 2, mat('#8a6a3a'), FLAT)
  // Mud slopped over the bottom of the wheels: they're sunk to the axles.
  const slop = (cx) => {
    c.polygon([[cx - 26, 182], [cx - 16, 176], [cx - 4, 179], [cx + 8, 175], [cx + 22, 180], [cx + 26, 186], [cx - 24, 187]], mat('#523822'), FLAT)
    c.dots([[cx - 14, 177], [cx - 13, 177], [cx + 7, 176], [cx + 8, 176]], '#8a6a48')
    c.dots([[cx - 20, 172], [cx + 18, 168], [cx + 21, 174]], '#5e4129') // splashes stuck to the spokes
  }
  slop(132)
  slop(228)
  // The merchant, sweaty and waving the party over.
  const look = { facing: -1, skin: '#e2a878', hair: '#5a3a24', shirt: '#b8323a', pants: '#4a4a68', boots: '#3a2a20', hat: '#7a5a36', belt: '#2e2218' }
  person(c, 340, 204, { ...look, scale: 1.5 }, { frontHand: [9, 52], backHand: [-8, 18], mood: 'worried' })
  sweat(c, 352, 130)
  c.dots([[332, 203], [334, 202], [345, 203], [349, 202]], '#5a3e28') // mud on the boots
}

/** An old mine at dusk: the entrance has caved in, one cracked beam holds the rubble, and someone knocks from inside. */
const mine = (c) => {
  const rand = seeded(303)
  gradient(c, ['#161030', '#221840', '#36224e', '#562c58', '#80405a', '#ac6058'], 0, 124)
  stars(c, rand, 60, 50)
  fillRidge(c, ridge(41, 94, 16, [[0.02, 1], [0.05, 0.5], [0.11, 0.25]]), '#2e2444')
  fillRidge(c, ridge(42, 116, 8), '#221a34')
  gradient(c, ['#3c3444', '#352d3c', '#2c2532', '#241e2a'], 150, HEIGHT)
  speckle(c, rand, 600, { x0: 0, y0: 152, x1: 383, y1: 215 }, '#4a4252')
  speckle(c, rand, 400, { x0: 0, y0: 152, x1: 383, y1: 215 }, '#1e1824')
  // The cliff the mine is dug into, with rock layers, cracks and moss along its top.
  const cliff = [[10, 166], [40, 100], [76, 62], [120, 40], [170, 30], [232, 34], [284, 48], [326, 74], [358, 110], [378, 166]]
  const inCliff = insideOf(cliff)
  const area = boundsOf(cliff)
  c.polygon(cliff, mat('#5a4e62'), SOFT)
  for (let layer = 0; layer < 9; layer++) {
    const y = 48 + layer * 13
    for (let x = area.x0; x <= area.x1; x++) {
      const yy = Math.round(y + 3 * Math.sin(x * 0.04 + layer))
      if (inCliff(x, yy)) c.set(x, yy, '#463c50')
      if (inCliff(x, yy - 1) && layer % 2 === 0) c.set(x, yy - 1, '#6c6074')
    }
  }
  speckle(c, rand, 900, area, '#6e6278', inCliff)
  speckle(c, rand, 700, area, '#3e3448', inCliff)
  shadeAway(c, area, '#140e1c', 0.65, inCliff)
  for (const [x0, y0] of [[70, 90], [300, 70], [330, 120], [60, 130]]) {
    c.line([x0, y0], [x0 + 6, y0 + 10], 1, mat('#2a2232'), FLAT)
    c.line([x0 + 6, y0 + 10], [x0 + 3, y0 + 20], 1, mat('#2a2232'), FLAT)
  }
  grass(c, rand, 40, { x0: 90, y0: 34, x1: 300, y1: 46 }, '#5e8a4e', '#2e4a2e')
  // The dark mouth of the mine.
  c.rect(146, 72, 242, 162, mat('#0c0910'), FLAT)
  // Rubble packed in above the beam, from the lintel down.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 8; i++) {
      const x = 150 + i * 12 + (row % 2) * 6 + (rand() - 0.5) * 3
      stone(c, x, 78 + row * 7, 6.5 + rand() * 2, 5 + rand(), ['#6a6070', '#5c5264', '#787080'][between(rand, 0, 2)])
    }
  }
  // The one beam holding it all: sagging, cracked in the middle, dust trickling out.
  c.line([140, 112], [196, 116], 8, mat('#8a5c34'))
  c.line([196, 116], [250, 106], 8, mat('#8a5c34'))
  c.line([150, 111], [192, 114], 1, mat('#b07a48'), FLAT)
  c.dots([[194, 112], [195, 113], [196, 114], [197, 115], [196, 116], [197, 117], [198, 118]], '#2a1a10')
  c.dots([[194, 124], [197, 129], [193, 134], [196, 139]], '#8a8090')
  // The rubble heaped below, with a dark gap left between it and the beam.
  stonePile(c, rand, 194, 164, 104, 26, ['#6a6070', '#5c5264', '#787080', '#504858'])
  // Knocking from the other side: a burst of light in the gap with ripples of sound.
  const knock = (x, y) => {
    c.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1], [x - 3, y], [x + 3, y], [x, y - 3], [x, y + 3], [x - 2, y - 2], [x + 2, y - 2], [x - 2, y + 2], [x + 2, y + 2]], '#ffe08a')
    c.dots([[x, y]], '#ffffff')
  }
  knock(178, 128)
  knock(214, 126)
  for (const r of [7, 11]) {
    for (let a = -0.8; a <= 0.8; a += 0.2) {
      c.set(Math.round(196 + Math.cos(a) * r * 2.2), Math.round(127 + Math.sin(a) * r * 0.6), '#c0a060')
      c.set(Math.round(196 - Math.cos(a) * r * 2.2), Math.round(127 + Math.sin(a) * r * 0.6), '#c0a060')
    }
  }
  // The timber frame around the entrance, with grain lines and nails.
  for (const [x0, x1] of [[134, 145], [243, 254]]) {
    c.rect(x0, 66, x1, 164, mat('#7a5030'))
    for (let y = 72; y < 160; y += 9) c.line([x0 + 3, y], [x0 + 3, y + 5], 1, mat('#5a3a22'), FLAT)
  }
  c.rect(126, 58, 262, 71, mat('#86583a'))
  c.line([130, 63], [258, 63], 1, mat('#5e3c24'), FLAT)
  c.dots([[132, 61], [133, 61], [255, 61], [256, 61], [139, 68], [249, 68]], '#c8c4d0')
  // Rails running out of the mine, and a cart of ore left beside them.
  for (let y = 168; y < 216; y += 7) c.line([196 - (y - 160) * 0.9, y], [196 + (y - 160) * 0.9 + 8, y], 3, mat('#4a3424'), FLAT)
  c.line([186, 164], [146, 216], 2, mat('#8a8a98'), FLAT)
  c.line([206, 164], [250, 216], 2, mat('#8a8a98'), FLAT)
  c.ellipse(286, 196, 7, 7, mat('#3a3a44'))
  c.ellipse(320, 196, 7, 7, mat('#3a3a44'))
  c.polygon([[270, 166], [336, 166], [330, 194], [276, 194]], mat('#6a6a78'))
  c.line([272, 172], [334, 172], 1, mat('#4a4a58'), FLAT)
  stonePile(c, rand, 303, 168, 56, 12, ['#5c5264', '#787080'])
  c.dots([[292, 158], [310, 156], [300, 162], [318, 160]], '#9ae8ff') // glints of ore
  // A lantern on a crate, throwing warm light over the ground.
  glow(c, 94, 160, 54, '#ffae50', 0.5)
  c.rect(80, 168, 108, 188, mat('#7a5232'))
  c.line([80, 178], [108, 178], 1, mat('#4e321c'), FLAT)
  c.rect(88, 152, 100, 167, mat('#3a3030'))
  c.rect(90, 155, 98, 165, mat('#ffd27a'), FLAT)
  c.dots([[93, 158], [94, 158], [94, 159]], '#ffffff')
  c.line([90, 151], [94, 146], 1, mat('#3a3030'), FLAT)
  c.line([94, 146], [98, 151], 1, mat('#3a3030'), FLAT)
  // A pickaxe left leaning on the frame.
  c.line([124, 162], [116, 116], 3, mat('#7a5232'))
  c.polygon([[104, 118], [116, 112], [130, 116], [117, 116]], mat('#9a9aa8'))
}

/** A glowing tree for the orchard: trunk, a round dark crown and soft green apples. */
const glowingTree = (c, rand, x, y, s) => {
  glow(c, x, y - 6 * s, 34 * s, '#3ab868', 0.3)
  c.polygon([[x - 4 * s, y], [x + 4 * s, y], [x + 2.5 * s, y - 34 * s], [x - 2.5 * s, y - 34 * s]], mat('#2a2220'))
  c.line([x, y - 26 * s], [x - 10 * s, y - 38 * s], 2.5 * s, mat('#2a2220'))
  c.line([x, y - 28 * s], [x + 11 * s, y - 40 * s], 2.5 * s, mat('#2a2220'))
  const leaves = ['#173a2c', '#1c4634', '#123024', '#21503a']
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    c.ellipse(x + Math.cos(a) * 14 * s, y - 46 * s + Math.sin(a) * 9 * s, 11 * s, 9 * s, mat(leaves[i % leaves.length]), SOFT)
  }
  c.ellipse(x - 3 * s, y - 50 * s, 13 * s, 10 * s, mat('#245a40'), SOFT)
  for (let i = 0; i < 10; i++) {
    const ax = x + (rand() - 0.5) * 38 * s
    const ay = y - 46 * s + (rand() - 0.5) * 22 * s
    glow(c, ax, ay, 7 * s, '#6cf090', 0.6)
    c.ellipse(ax, ay, Math.max(1.2, 2.2 * s), Math.max(1.2, 2.2 * s), mat('#a8ff90'), SOFT)
    c.set(Math.round(ax - s), Math.round(ay - s), '#f0ffe8')
  }
}

/** An old headstone half sunk in the grass, lit green from above. */
const headstone = (c, x, y, s, hex = '#4c5866', cross = false) => {
  if (cross) {
    c.rect(x - 1.5 * s, y - 16 * s, x + 1.5 * s, y, mat(hex))
    c.rect(x - 6 * s, y - 12 * s, x + 6 * s, y - 9 * s, mat(hex))
  } else {
    c.rect(x - 5 * s, y - 10 * s, x + 5 * s, y, mat(hex))
    c.ellipse(x, y - 10 * s, 5 * s, 4 * s, mat(hex))
    c.rect(x - 4 * s, y - 10 * s, x + 4 * s, y - 2 * s, mat(hex), SOFT)
    c.line([x - 2.5 * s, y - 7 * s], [x + 2.5 * s, y - 7 * s], 1, mat(tint(hex, -0.35)), FLAT)
    c.line([x - 2.5 * s, y - 4 * s], [x + 1.5 * s, y - 4 * s], 1, mat(tint(hex, -0.35)), FLAT)
  }
  c.ellipse(x, y + 1, 8 * s, 2 * s, mat('#0e1c18'), FLAT)
}

/** An orchard at night whose apples all glow green, its trees in rows over old graves. */
const orchard = (c) => {
  const rand = seeded(304)
  gradient(c, ['#04070f', '#070e1c', '#0c182a', '#122236', '#182c40'], 0, 112)
  stars(c, rand, 130, 90)
  fillRidge(c, ridge(51, 104, 5, [[0.06, 1], [0.15, 0.5]]), '#0a161c')
  gradient(c, ['#0b1a1c', '#0f201e', '#122620', '#152c22'], 106, HEIGHT)
  grass(c, rand, 200, { x0: 0, y0: 110, x1: 383, y1: 214 }, '#2a5a3a', '#08140e')
  // Three rows of trees, back to front, smaller and closer together further away.
  const rows = [
    { y: 118, s: 0.42, xs: [24, 76, 128, 180, 232, 284, 336] },
    { y: 148, s: 0.66, xs: [40, 116, 192, 268, 344] },
    { y: 198, s: 1, xs: [70, 192, 314] },
  ]
  for (const row of rows) {
    for (const x of row.xs) {
      glowingTree(c, rand, x, row.y, row.s)
      headstone(c, x + 16 * row.s, row.y + 2, row.s * 1.2, '#4c5866', rand() < 0.3)
    }
    mist(c, row.y + 4, 4, '#3a8a5a', 0.12)
  }
}

/** One sky colour at a pixel of a dithered gradient (like gradient(), for mixing two skies). */
const gradientAt = (colors, y, y0, y1, x) => {
  const p = ((y - y0) / Math.max(1, y1 - y0 - 1)) * (colors.length - 1)
  const i = Math.max(0, Math.min(colors.length - 2, Math.floor(p)))
  const f = Math.min(1, Math.max(0, (p - i - 0.5) / 0.5))
  return f > threshold(x, y) ? colors[i + 1] : colors[i]
}

/** A pilgrim in a white hooded robe with a staff, walking right; feet at (x, y), s = scale. */
const pilgrim = (c, x, y, s) => {
  c.ellipse(x, y, 11 * s, 2.5 * s, mat('#3e5a30'), FLAT)
  c.line([x + 9 * s, y], [x + 11 * s, y - 54 * s], Math.max(1, 2 * s), mat('#7a5634'))
  const robe = mat('#ecebe2')
  c.polygon([[x - 6 * s, y - 34 * s], [x + 6 * s, y - 34 * s], [x + 10 * s, y - 1], [x - 11 * s, y - 1]], robe)
  for (const dx of [-5, -1, 4]) c.line([x + dx * 0.6 * s, y - 20 * s], [x + dx * s, y - 2], Math.max(1, s * 0.8), mat(robe.shade), FLAT)
  c.line([x - 6 * s, y - 21 * s], [x + 7 * s, y - 21 * s], Math.max(1, 1.5 * s), mat('#b8955a'), FLAT)
  c.line([x + 3 * s, y - 23 * s], [x + 4 * s, y - 14 * s], Math.max(1, s), mat('#b8955a'), FLAT)
  c.rect(x - 4 * s, y - 2 * s, x + 6 * s, y, mat('#5a4230'), FLAT)
  c.line([x + 3 * s, y - 31 * s], [x + 10 * s, y - 26 * s], 3.5 * s, robe)
  hand(c, [x + 10 * s, y - 26 * s], '#d8a47a', 1.8 * s)
  c.ellipse(x, y - 39 * s, 7 * s, 8 * s, robe)
  c.ellipse(x + 2.5 * s, y - 38 * s, 3.5 * s, 4.5 * s, mat('#6a4c3a'), FLAT)
  c.ellipse(x + 3.5 * s, y - 37.5 * s, 2.2 * s, 3.4 * s, mat('#c89070'), FLAT)
  if (s > 0.6) c.dots([[Math.round(x + 4 * s), Math.round(y - 39 * s)]], '#1a1420')
}

/** Pilgrims in white walk the wrong way down a winding road, toward a dark tower under a storm. */
const pilgrims = (c) => {
  const rand = seeded(305)
  const day = ['#5e94c8', '#7aaad8', '#9cc0e4', '#c2d8ea']
  const storm = ['#140e22', '#22182e', '#34243e', '#4a3248']
  for (let y = 0; y < 124; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const stormy = Math.min(1, Math.max(0, (x - 200) / 140))
      const stepped = Math.floor(stormy * 4 + threshold(x, y)) / 4
      c.set(x, y, mix(gradientAt(day, y, 0, 124, x), gradientAt(storm, y, 0, 124, x), stepped))
    }
  }
  cloud(c, 30, 30, 64)
  cloud(c, 130, 16, 52)
  // Storm clouds piled over the villain's land, with a fork of lightning.
  for (let i = 0; i < 9; i++) {
    const [x, y] = [262 + i * 15, 16 + (i % 3) * 8]
    c.ellipse(x, y, 22, 12, mat('#4a3c5a'), FLAT) // the rim the lightning catches
    c.ellipse(x + 1, y + 2, 22, 11, mat(['#2a2034', '#30263c', '#241c2e'][i % 3]), FLAT)
  }
  c.line([300, 30], [292, 50], 2, mat('#f4f0ff'), FLAT)
  c.line([292, 50], [300, 58], 2, mat('#f4f0ff'), FLAT)
  c.line([300, 58], [294, 76], 1, mat('#f4f0ff'), FLAT)
  glow(c, 296, 52, 22, '#b8a8ff', 0.35)
  fillRidge(c, ridge(52, 112, 8), '#7894a8')
  fillRidge(c, ridge(53, 122, 5), '#5a8a58')
  // The villain's tower on a black crag, its window burning red.
  const crag = [[284, 124], [300, 100], [314, 92], [348, 90], [364, 102], [380, 124]]
  c.polygon(crag, mat('#2c2430'))
  c.rect(318, 38, 344, 94, mat('#2e2638'))
  for (let x = 316; x <= 342; x += 7) c.rect(x, 32, x + 4, 38, mat('#2e2638'))
  for (let y = 46; y < 92; y += 8) c.line([318, y], [344, y], 1, mat('#221c2a'), FLAT)
  glow(c, 331, 56, 16, '#ff4a3a', 0.6)
  c.rect(328, 52, 334, 61, mat('#ff6a4a'), FLAT)
  c.dots([[330, 54]], '#ffe0a0')
  gradient(c, ['#76a650', '#6a9a46', '#5c8c3e', '#4e7e36'], 124, HEIGHT)
  grass(c, rand, 170, { x0: 0, y0: 128, x1: 383, y1: 214 }, '#94c066', '#3e6a2c')
  // The winding road from the near left to the tower's crag.
  const centre = (t) => [70 + 236 * t + 36 * Math.sin(t * Math.PI * 1.6), 216 - 94 * t ** 0.85]
  const half = (t) => 34 * (1 - t) + 3
  const left = []
  const right = []
  for (let t = 0; t <= 1.001; t += 0.05) {
    const [x, y] = centre(t)
    left.push([x - half(t), y])
    right.push([x + half(t), y])
  }
  c.polygon([...left, ...right.reverse()], mat('#b49470'), FLAT)
  for (let i = 0; i < 60; i++) {
    const t = rand()
    const [x, y] = centre(t)
    c.set(Math.round(x + (rand() - 0.5) * half(t) * 1.6), Math.round(y), rand() < 0.5 ? '#c8aa86' : '#8e7254')
  }
  // The storm's gloom creeps over the land on the right.
  shadeAway(c, { x0: 150, y0: 0, x1: 383, y1: 215 }, '#1a1024', 0.5, (x, y) => y > 90)
  // The pilgrims, smaller as they get further down the road.
  for (const t of [0.66, 0.55, 0.44, 0.32, 0.2, 0.08]) {
    const [x, y] = centre(t)
    pilgrim(c, Math.round(x), Math.round(y), 1.25 - t * 1.1)
  }
}

/** A town on the far bank: a wall, a gatehouse where the bridge ends, and roofs behind. */
const townAcrossTheRiver = (c, rand) => {
  for (let i = 0; i < 7; i++) {
    const x = 270 + i * 18
    const top = 82 + between(rand, -6, 6)
    c.rect(x, top, x + 14, 118, mat(['#d8c8a4', '#cbb896', '#e0d2b0'][i % 3]))
    c.polygon([[x - 3, top], [x + 7, top - 12], [x + 17, top]], mat(['#a84a3a', '#94402e', '#b85a44'][i % 3]))
    c.rect(x + 4, top + 6, x + 8, top + 11, mat('#4a3a3a'), FLAT)
  }
  c.rect(262, 104, 383, 140, mat('#a89c86'))
  for (let x = 262; x < WIDTH; x += 10) c.rect(x, 98, x + 5, 104, mat('#a89c86'))
  for (let y = 110; y < 140; y += 7) c.line([262, y], [383, y], 1, mat('#8a7e6a'), FLAT)
  // The gatehouse at the bridge's end, with a banner and a dark archway.
  c.rect(318, 70, 362, 140, mat('#b4a88e'))
  for (let x = 316; x < 364; x += 9) c.rect(x, 64, x + 5, 70, mat('#b4a88e'))
  c.rect(328, 110, 352, 140, mat('#1e1a20'), FLAT)
  c.ellipse(340, 110, 12, 8, mat('#1e1a20'), FLAT)
  c.line([340, 50], [340, 66], 1, mat('#5a4a3a'), FLAT)
  c.polygon([[341, 50], [354, 53], [341, 57]], mat('#2a9a9a'))
}

/** A huge pit fighter, bare-chested and bald, arms flexed, bellowing; feet at (x, y). */
const pitFighter = (c, x, y) => {
  const skin = '#c98a5e'
  const trousers = mat('#6a4e3a')
  // Legs in baggy trousers with wrapped shins.
  c.polygon([[x - 20, y - 46], [x - 2, y - 46], [x - 4, y - 8], [x - 20, y - 8]], trousers)
  c.polygon([[x + 2, y - 46], [x + 20, y - 46], [x + 20, y - 8], [x + 4, y - 8]], trousers)
  for (const lx of [-12, 12]) {
    c.rect(x + lx - 8, y - 10, x + lx + 8, y - 1, mat('#d8c8a8'))
    c.line([x + lx - 8, y - 6], [x + lx + 8, y - 5], 1, mat('#a89878'), FLAT)
  }
  c.line([x - 8, y - 44], [x - 10, y - 14], 1, mat(trousers.shade), FLAT)
  c.line([x + 10, y - 44], [x + 12, y - 14], 1, mat(trousers.shade), FLAT)
  // Arms raised in a flex: upper arm out, forearm up, big fists.
  for (const side of [-1, 1]) {
    c.line([x + side * 26, y - 92], [x + side * 46, y - 104], 15, mat(skin))
    c.ellipse(x + side * 38, y - 104, 9, 7, mat(skin), SOFT) // the bicep
    c.line([x + side * 46, y - 104], [x + side * 42, y - 126], 13, mat(skin))
    c.rect(x + side * 42 - 6, y - 118, x + side * 42 + 6, y - 114, mat('#d8c8a8'))
    c.ellipse(x + side * 42, y - 131, 8, 7, mat(skin))
    c.line([x + side * 42 - 4, y - 131], [x + side * 42 + 4, y - 131], 1, mat(tint(skin, -0.4)), FLAT)
  }
  // A barrel chest: shoulders, pecs and a stack of belly muscles.
  c.ellipse(x - 24, y - 92, 12, 10, mat(skin))
  c.ellipse(x + 24, y - 92, 12, 10, mat(skin))
  c.polygon([[x - 28, y - 98], [x + 28, y - 98], [x + 22, y - 48], [x - 22, y - 48]], mat(skin))
  c.ellipse(x - 11, y - 86, 11, 7, mat(skin), SOFT)
  c.ellipse(x + 11, y - 86, 11, 7, mat(skin), SOFT)
  c.line([x, y - 92], [x, y - 52], 1, mat(tint(skin, -0.35)), FLAT)
  for (const row of [74, 66, 58]) {
    c.line([x - 9, y - row], [x - 2, y - row], 1, mat(tint(skin, -0.3)), FLAT)
    c.line([x + 2, y - row], [x + 9, y - row], 1, mat(tint(skin, -0.3)), FLAT)
  }
  c.line([x + 6, y - 90], [x + 16, y - 80], 1, mat('#e8b090'), FLAT) // an old scar
  // A wide belt with a big brass buckle.
  c.rect(x - 23, y - 52, x + 23, y - 44, mat('#3e2a1e'))
  c.rect(x - 6, y - 53, x + 6, y - 43, mat('#d8a840'))
  c.rect(x - 3, y - 50, x + 3, y - 46, mat('#3e2a1e'), FLAT)
  // A thick neck and a bald head with a beard, roaring.
  c.rect(x - 9, y - 106, x + 9, y - 96, mat(tint(skin, -0.12)))
  c.ellipse(x, y - 114, 13, 14, mat(skin))
  c.ellipse(x - 13, y - 113, 3, 4, mat(skin))
  c.ellipse(x + 13, y - 113, 3, 4, mat(skin))
  c.dots([[x - 6, y - 124], [x - 5, y - 124], [x - 6, y - 123]], '#f0c8a0') // shine on the bald head
  c.paint((px, py) => ((px - x) / 13) ** 2 + ((py - (y - 112)) / 13) ** 2 <= 1 && py > y - 112, { x0: x - 13, y0: y - 112, x1: x + 13, y1: y - 98 }, mat('#4a2e1e'))
  c.line([x - 8, y - 120], [x - 2, y - 117], 2, mat('#3a2418'), FLAT) // angry brows
  c.line([x + 8, y - 120], [x + 2, y - 117], 2, mat('#3a2418'), FLAT)
  c.dots([[x - 5, y - 115], [x - 4, y - 115], [x + 4, y - 115], [x + 5, y - 115]], '#1a1420')
  c.line([x, y - 116], [x + 1, y - 111], 2, mat(tint(skin, -0.2)), FLAT)
  c.ellipse(x, y - 105, 5, 4, mat('#5a1820'), FLAT)
  c.rect(x - 4, y - 109, x + 4, y - 108, mat('#f0ece0'), FLAT)
  // The bellow: lines bursting out from his mouth.
  for (const [dx, dy] of [[-1, -0.5], [1, -0.5], [-1, 0.3], [1, 0.3]]) c.line([x + dx * 20, y - 108 + dy * 12], [x + dx * 30, y - 108 + dy * 20], 2, mat('#ffffff'), FLAT)
}

/** A huge pit fighter blocks the bridge into town and bellows for someone to wrestle. */
const pitfighter = (c) => {
  const rand = seeded(306)
  gradient(c, ['#5288c0', '#6c9cd0', '#8cb4de', '#b0cce6', '#d2e0ea'], 0, 120)
  cloud(c, 30, 24, 60)
  cloud(c, 170, 14, 80)
  fillRidge(c, ridge(61, 100, 8), '#8aa6bc')
  fillRidge(c, ridge(62, 114, 5), '#6a9a6e')
  townAcrossTheRiver(c, rand)
  // The near bank on the left and the river under the bridge, with ripples of light.
  gradient(c, ['#5a8ab4', '#4a78a2', '#3c6690', '#30567e'], 140, HEIGHT)
  for (let i = 0; i < 70; i++) {
    const x = between(rand, 0, 380)
    const y = between(rand, 168, 214)
    c.line([x, y], [x + between(rand, 3, 8), y], 1, mat(rand() < 0.6 ? '#8cb8dc' : '#24486c'), FLAT)
  }
  c.polygon([[0, 118], [90, 122], [120, 146], [0, 150]], mat('#5e9046'), SOFT)
  grass(c, rand, 20, { x0: 4, y0: 124, x1: 90, y1: 146 }, '#8ab860', '#3e6a2c')
  // The bridge: back railing, a deck of planks with a dark front edge, and stone piers in the water.
  for (const px of [70, 190, 310]) c.rect(px - 10, 162, px + 10, 216, mat('#8a8274'))
  c.line([0, 120], [384, 116], 3, mat('#7a5232'))
  c.line([0, 132], [384, 128], 3, mat('#7a5232'))
  for (let px = 6; px < WIDTH; px += 28) c.rect(px, 112, px + 4, 146, mat('#6e4828'))
  c.rect(0, 142, 383, 152, mat('#a07448'), FLAT)
  for (let px = 0; px < WIDTH; px += 9) c.line([px, 142], [px - 2, 152], 1, mat('#7a5634'), FLAT)
  c.line([0, 142], [383, 142], 1, mat('#c0946a'), FLAT)
  c.rect(0, 153, 383, 162, mat('#5a3a22'), FLAT)
  c.line([0, 157], [383, 157], 1, mat('#4a2e1a'), FLAT)
  // An adventurer from the party, sword drawn, sizing him up.
  const look = { facing: 1, skin: '#e8b890', hair: '#2a1e18', shirt: '#2a8a8a', pants: '#3a3a52', boots: '#3a2a20', scale: 1.15 }
  c.line([112, 128], [124, 92], 2, mat('#c8d0e0'))
  person(c, 104, 150, look, { frontHand: [7, 20], backHand: [-7, 17] })
  c.rect(110, 124, 116, 126, mat('#b0903a'))
  // The pit fighter, filling the bridge.
  c.ellipse(250, 150, 34, 3, mat('#7a5634'), FLAT)
  pitFighter(c, 250, 150)
}

/** A cliff face with layered rock: bands of colour that wave a little, shadowed on the right. */
const layeredCliff = (c, rand, points, bands) => {
  const inside = insideOf(points)
  const area = boundsOf(points)
  for (let y = area.y0; y <= area.y1; y++) {
    for (let x = area.x0; x <= area.x1; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue
      const band = Math.floor((y + 5 * Math.sin(x * 0.045)) / 11)
      c.set(x, y, bands[((band % bands.length) + bands.length) % bands.length])
    }
  }
  speckle(c, rand, 900, area, tint(bands[0], -0.25), inside)
  speckle(c, rand, 500, area, tint(bands[2], 0.2), inside)
  shadeAway(c, area, '#3a2a20', 0.45, inside)
}

/** A falling boulder with a trail of dust behind it (the trail points back to where it fell from). */
const fallingBoulder = (c, x, y, r, [tx, ty]) => {
  for (let i = 1; i <= 6; i++) {
    const t = i / 6
    c.ellipse(x + (tx - x) * t * 0.6, y + (ty - y) * t * 0.6, r * (1 - t * 0.6), r * (1 - t * 0.6), mat(mix('#d8c8a8', '#a8c4de', t)), FLAT)
  }
  stone(c, x, y, r, r * 0.88, '#8a8278')
  for (const a of [0.4, 2.1, 4.0]) c.set(Math.round(x + Math.cos(a) * (r + 4)), Math.round(y + Math.sin(a) * (r + 4)), '#7a7268')
}

/** Boulders crash down the cliff onto the road; at the top a grey troll lifts the next one. */
const rockslide = (c) => {
  const rand = seeded(307)
  gradient(c, ['#5088c0', '#6c9ed0', '#90b8e0', '#b4d0e8', '#d4e2ec'], 0, 150)
  cloud(c, 24, 30, 64)
  cloud(c, 120, 56, 44)
  fillRidge(c, ridge(71, 116, 12), '#8ea4bc')
  fillRidge(c, ridge(72, 136, 6), '#6c9a68')
  gradient(c, ['#72a24c', '#669644', '#5a8a3c'], 140, HEIGHT)
  grass(c, rand, 90, { x0: 0, y0: 146, x1: 200, y1: 214 }, '#94c066', '#3e6a2c')
  // The cliff on the right, flat-topped, with grass along its top edge.
  const cliff = [[160, 200], [176, 150], [196, 118], [214, 96], [238, 80], [262, 74], [384, 74], [384, 200]]
  layeredCliff(c, rand, cliff, ['#b09670', '#a2865e', '#c0a67e', '#987c56'])
  c.polygon([[236, 80], [262, 72], [384, 72], [384, 78], [262, 78]], mat('#5e9046'), FLAT)
  grass(c, rand, 30, { x0: 250, y0: 70, x1: 380, y1: 74 }, '#8ab860', '#3e6a2c')
  // The road along the bottom, with the first boulder landed in a burst of dust.
  c.polygon([[0, 184], [384, 176], [384, 216], [0, 216]], mat('#a8885e'), FLAT)
  speckle(c, rand, 260, { x0: 0, y0: 178, x1: 383, y1: 215 }, '#8a6c48', (x, y) => y > 182 - x / 48)
  speckle(c, rand, 200, { x0: 0, y0: 178, x1: 383, y1: 215 }, '#c4a47a', (x, y) => y > 182 - x / 48)
  for (const [dx, dy, r] of [[-22, 0, 12], [22, -2, 13], [0, -10, 14], [-36, 6, 8], [38, 4, 9]]) c.ellipse(96 + dx, 188 + dy, r, r * 0.7, mat('#e0d2b6'), SOFT)
  stone(c, 96, 190, 15, 12, '#8a8278')
  stonePile(c, rand, 140, 206, 30, 8, ['#8a8278', '#7a7268'])
  // Boulders still falling, each trailing dust back up toward the cliff top.
  fallingBoulder(c, 196, 46, 11, [250, 20])
  fallingBoulder(c, 142, 104, 13, [200, 60])
  fallingBoulder(c, 182, 152, 9, [220, 110])
  c.dots([[170, 70], [160, 84], [190, 120], [130, 130], [150, 160], [210, 136]], '#7a7268')
  // The troll at the top, hefting the next boulder over its head.
  const troll = mat('#8c9098')
  c.line([318, 58], [312, 74], 8, troll)
  c.line([334, 58], [340, 74], 8, troll)
  c.ellipse(326, 50, 17, 14, troll)
  c.ellipse(320, 46, 7, 6, mat('#a4a8b0'), SOFT)
  c.line([312, 42], [306, 20], 7, troll)
  c.line([340, 42], [346, 20], 7, troll)
  c.ellipse(326, 34, 9, 8, troll)
  c.dots([[322, 33], [323, 33], [329, 33], [330, 33]], '#ffd84a')
  c.dots([[323, 39], [329, 39]], '#f0ece0') // tusks
  c.line([318, 30], [323, 31], 1, mat('#5a5e66'), FLAT)
  c.line([334, 30], [329, 31], 1, mat('#5a5e66'), FLAT)
  c.rect(312, 54, 340, 60, mat('#6a4a30'))
  stone(c, 326, 12, 22, 13, '#7e786e')
}

/** A wayside shrine where three roads meet: moss-covered stone, an offering bowl heaped with coins. */
const shrine = (c) => {
  const rand = seeded(308)
  gradient(c, ['#5e98cc', '#7cb0dc', '#a2c8e6', '#cadcea', '#e8e4d4'], 0, 118)
  cloud(c, 40, 30, 70)
  cloud(c, 270, 22, 60)
  fillRidge(c, ridge(81, 104, 8), '#8ea8bc')
  fillRidge(c, ridge(82, 116, 5), '#6a9a6e')
  fillRidge(c, ridge(83, 124, 4, [[0.08, 1], [0.21, 0.4]]), '#3e6e48')
  gradient(c, ['#78a852', '#6c9c48', '#5e8e40', '#508038'], 126, HEIGHT)
  grass(c, rand, 170, { x0: 0, y0: 130, x1: 383, y1: 214 }, '#96c268', '#3e6a2c')
  // Three roads: one coming toward us, one off to the left and one off to the right.
  const dirt = mat('#b49470')
  c.polygon([[172, 152], [212, 152], [280, 216], [104, 216]], dirt, FLAT)
  c.polygon([[0, 130], [0, 142], [180, 158], [184, 148]], dirt, FLAT)
  c.polygon([[384, 128], [384, 140], [204, 158], [200, 148]], dirt, FLAT)
  speckle(c, rand, 300, { x0: 0, y0: 128, x1: 383, y1: 215 }, '#8e7254', (x, y) => colorAt(c, x, y) === dirt.base)
  speckle(c, rand, 200, { x0: 0, y0: 128, x1: 383, y1: 215 }, '#c8aa86', (x, y) => colorAt(c, x, y) === dirt.base)
  // A tree and a bush on either side.
  c.line([40, 150], [44, 90], 8, mat('#5a3e28'))
  for (const [dx, dy, r] of [[-18, -6, 20], [16, -8, 20], [0, -24, 22], [-6, 4, 16], [20, 8, 14]]) c.ellipse(44 + dx, 82 + dy, r, r * 0.85, mat(['#3e7a3e', '#468a44', '#356c36'][Math.abs(dx) % 3]), SOFT)
  c.ellipse(350, 150, 20, 12, mat('#3e7a3e'), SOFT)
  c.dots([[344, 146], [356, 148], [350, 142]], '#e86a7a')
  // The shrine: steps, a stone pillar with a niche, and a slate roof, all furred with moss.
  c.rect(156, 140, 228, 152, mat('#8a8880'))
  c.rect(164, 132, 220, 141, mat('#94928a'))
  c.rect(172, 76, 212, 132, mat('#9a988e'))
  for (let y = 88; y < 132; y += 10) c.line([172, y], [212, y], 1, mat('#76746c'), FLAT)
  for (let y = 78; y < 132; y += 20) c.line([192, y], [192, y + 10], 1, mat('#76746c'), FLAT)
  c.rect(180, 92, 204, 124, mat('#2a2622'), FLAT)
  c.ellipse(192, 92, 12, 8, mat('#2a2622'), FLAT)
  c.ellipse(192, 104, 4, 5, mat('#c8c0a8')) // a little worn statue in the niche
  c.rect(188, 108, 196, 122, mat('#c8c0a8'))
  c.polygon([[162, 78], [192, 58], [222, 78], [216, 82], [168, 82]], mat('#5c5868'))
  c.line([162, 78], [222, 78], 1, mat('#3e3a48'), FLAT)
  const moss = (x0, y0, x1, y1, count) => {
    speckle(c, rand, count, { x0, y0, x1, y1 }, '#5a8a3a')
    speckle(c, rand, count / 2, { x0, y0, x1, y1 }, '#7aaa4a')
  }
  moss(166, 64, 218, 80, 120)
  moss(172, 78, 212, 90, 60)
  moss(156, 138, 228, 150, 50)
  for (const x of [170, 178, 210]) c.line([x, 82], [x + 1, 82 + between(rand, 8, 18)], 1, mat('#4a7a32'), FLAT) // ivy
  // The offering bowl on the ledge, heaped with old coins.
  c.ellipse(192, 128, 16, 5, mat('#8a6a3a'))
  for (let i = 0; i < 14; i++) c.ellipse(180 + (i % 7) * 4 + (i > 6 ? 2 : 0), 124 - (i > 6 ? 3 : 0), 2.5, 1.6, mat(['#e8c050', '#d0a840', '#f0d070'][i % 3]))
  c.dots([[183, 121], [191, 120], [199, 122], [187, 124]], '#fff6c8')
  // Flowers left at the steps, and a signpost pointing down each road.
  c.dots([[158, 151], [162, 150], [226, 151], [222, 152], [218, 150]], '#e86a7a')
  c.dots([[160, 152], [224, 150], [220, 152]], '#f4e070')
  c.rect(128, 112, 131, 154, mat('#7a5634'))
  c.polygon([[110, 114], [128, 114], [128, 120], [110, 120], [106, 117]], mat('#a07a4a'))
  c.polygon([[131, 120], [150, 120], [154, 123], [150, 126], [131, 126]], mat('#a07a4a'))
  c.polygon([[131, 130], [146, 130], [146, 136], [131, 136]], mat('#946e40'))
}

/** A music note: a round head and a stem with a flag, glowing. */
const note = (c, x, y, hex = '#7aff9a') => {
  glow(c, x + 2, y - 3, 9, hex, 0.45)
  c.ellipse(x, y, 2.6, 2, mat(hex), FLAT)
  c.line([x + 2, y], [x + 2, y - 9], 1, mat(hex), FLAT)
  c.dots([[x + 3, y - 9], [x + 4, y - 8], [x + 4, y - 7], [x + 5, y - 6]], hex)
}

/** A graveyard at night where the graves hum; a purple-hooded skeleton conducts from a tomb. */
const singingGraves = (c) => {
  const rand = seeded(309)
  gradient(c, ['#090616', '#130b28', '#1f1238', '#2c1a48', '#3a2454'], 0, 128)
  stars(c, rand, 120, 100)
  moon(c, 322, 34, 12, '#f0e8d8', '#9a7ad8')
  fillRidge(c, ridge(91, 116, 7), '#1c1432')
  // A dead tree, black against the sky.
  c.line([40, 140], [46, 70], 6, mat('#0e0a1a'), FLAT)
  for (const [a, b] of [[[44, 96], [20, 74]], [[45, 84], [70, 62]], [[30, 84], [24, 66]], [[60, 70], [66, 52]], [[46, 74], [42, 52]]]) c.line(a, b, 2, mat('#0e0a1a'), FLAT)
  gradient(c, ['#221c34', '#1c172c', '#161224', '#110e1c'], 126, HEIGHT)
  speckle(c, rand, 300, { x0: 0, y0: 128, x1: 383, y1: 215 }, '#2e2642')
  // The iron fence at the back.
  c.line([0, 118], [384, 118], 1, mat('#0c0a14'), FLAT)
  c.line([0, 126], [384, 126], 1, mat('#0c0a14'), FLAT)
  for (let x = 2; x < WIDTH; x += 8) {
    c.line([x, 112], [x, 132], 1, mat('#0c0a14'), FLAT)
    c.dots([[x, 110], [x - 1, 111], [x + 1, 111]], '#0c0a14')
  }
  // Graves all over, back to front, some humming (little sound lines beside them).
  const graves = [[70, 140, 0.8], [110, 136, 0.7], [270, 138, 0.7], [312, 142, 0.8], [350, 136, 0.7], [40, 168, 1.1], [98, 176, 1.2], [290, 172, 1.2], [344, 180, 1.3], [24, 206, 1.5], [130, 208, 1.4], [256, 210, 1.5], [364, 212, 1.4]]
  graves.forEach(([x, y, size], i) => {
    headstone(c, x, y, size * 1.3, ['#5a5670', '#4e4a64', '#666280'][i % 3], i % 4 === 1)
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        c.line([x + side * 10 * size, y - 12 * size], [x + side * 12 * size, y - 8 * size], 1, mat('#7aff9a'), FLAT)
        c.line([x + side * 12 * size, y - 8 * size], [x + side * 10 * size, y - 4 * size], 1, mat('#7aff9a'), FLAT)
      }
    }
  })
  mist(c, 150, 8, '#6a5a9a', 0.25)
  // The tomb in the middle: a stone chest with a heavy lid and a carved skull.
  c.rect(146, 124, 238, 168, mat('#5e5a74'))
  c.rect(140, 116, 244, 126, mat('#6c6884'))
  c.rect(178, 134, 206, 158, mat('#4e4a64'))
  c.ellipse(192, 144, 5, 5, mat('#8a86a0'))
  c.dots([[190, 143], [194, 143]], '#2a2638')
  speckle(c, rand, 40, { x0: 146, y0: 124, x1: 238, y1: 168 }, '#4a7a52')
  // The conductor: a skeleton in a purple hooded robe, baton up.
  glow(c, 192, 80, 60, '#9a5ad8', 0.3)
  const robe = mat('#6a3a9a')
  c.polygon([[180, 66], [204, 66], [214, 116], [170, 116]], robe)
  for (const dx of [-6, 0, 7]) c.line([192 + dx * 0.6, 80], [192 + dx * 1.4, 115], 1, mat(robe.shade), FLAT)
  c.line([180, 70], [164, 58], 6, robe) // the left sleeve, hand spread
  c.dots([[160, 54], [161, 52], [163, 51], [165, 52], [158, 57], [159, 55]], '#e8e4d0')
  c.line([204, 70], [222, 56], 6, robe) // the right sleeve, holding the baton
  c.ellipse(224, 54, 2.5, 2.5, mat('#e8e4d0'), FLAT)
  c.line([225, 53], [236, 38], 1, mat('#ffffff'), FLAT)
  c.ellipse(192, 56, 11, 12, robe)
  c.ellipse(193, 58, 7, 8, mat('#24123a'), FLAT)
  c.ellipse(193, 58, 5, 6, mat('#e8e4d0'))
  c.dots([[191, 57], [195, 57]], '#7aff9a')
  c.dots([[190, 57], [196, 57]], '#2a1a3a')
  c.line([191, 62], [195, 62], 1, mat('#8a8470'), FLAT)
  c.dots([[192, 62], [194, 62]], '#e8e4d0')
  // Music notes rising from the graves and the baton.
  for (const [x, y] of [[240, 30], [258, 50], [140, 40], [120, 64], [60, 118], [300, 112], [86, 150], [326, 150], [250, 90]]) note(c, x, y)
}

/** A capital Z for snoring, size pixels wide. */
const letterZ = (c, x, y, size, hex) => {
  c.line([x, y], [x + size, y], 1, mat(hex), FLAT)
  c.line([x + size, y], [x, y + size], 1, mat(hex), FLAT)
  c.line([x, y + size], [x + size, y + size], 1, mat(hex), FLAT)
}

/** A forest tree trunk with bark lines; nearer trunks are darker and wider. */
const trunk = (c, x, width, top, bottom, hex) => {
  c.rect(x - width / 2, top, x + width / 2, bottom, mat(hex))
  for (let y = top + 6; y < bottom; y += 9) c.line([x - width / 4, y], [x - width / 4 + 1, y + 4], 1, mat(tint(hex, -0.3)), FLAT)
  c.ellipse(x, bottom, width * 0.9, 3, mat(tint(hex, -0.2)), FLAT)
}

/** A mossy troll asleep across the forest path, snoring, his tree-sized club beside him. */
const sleepingGiant = (c) => {
  const rand = seeded(310)
  gradient(c, ['#e4f0c4', '#cce4ac', '#b0d494', '#94bc80'], 0, 130)
  // Far, hazy trunks; then nearer, darker ones.
  for (let i = 0; i < 12; i++) trunk(c, 14 + i * 33 + between(rand, -6, 6), 8, 0, 128, '#8aa886')
  for (let i = 0; i < 7; i++) trunk(c, 30 + i * 58 + between(rand, -8, 8), 14, 0, 136, '#5e7a52')
  // The canopy over everything.
  for (let i = 0; i < 26; i++) c.ellipse(between(rand, -10, 394), between(rand, -6, 30), between(rand, 20, 34), between(rand, 12, 20), mat(['#3e6a3a', '#4a7a42', '#34583a', '#568a48'][i % 4]), SOFT)
  gradient(c, ['#6a8a44', '#5e7e3c', '#527236', '#46642e'], 128, HEIGHT)
  grass(c, rand, 120, { x0: 0, y0: 132, x1: 383, y1: 214 }, '#88aa58', '#344c22')
  // The path, from deep in the woods to the front.
  c.polygon([[176, 128], [204, 128], [300, 216], [90, 216]], mat('#9a7c56'), FLAT)
  speckle(c, rand, 200, { x0: 90, y0: 128, x1: 300, y1: 215 }, '#7a5e3e', (x, y) => colorAt(c, x, y) === '#9a7c56')
  // Two big trunks close up at the edges.
  trunk(c, 14, 28, 0, 200, '#4a3a2a')
  trunk(c, 372, 30, 0, 206, '#4a3a2a')
  // Sunlight slanting in from the top left.
  lightShaft(c, 60, 26, 0.55, '#fff6c0', 0.2)
  lightShaft(c, 150, 18, 0.55, '#fff6c0', 0.16)
  // The troll's club: a whole tree trunk with knots and a leafy sprig.
  c.line([150, 200], [346, 186], 16, mat('#6a4a30'))
  c.ellipse(350, 186, 15, 15, mat('#7a5838'))
  for (const x of [190, 240, 290]) c.line([x, 193], [x + 14, 192], 1, mat('#4a321e'), FLAT)
  c.ellipse(270, 190, 3, 2, mat('#3a2614'), FLAT)
  c.line([300, 182], [312, 170], 2, mat('#6a4a30'))
  c.ellipse(314, 168, 5, 3, mat('#68a048'))
  c.ellipse(308, 166, 4, 3, mat('#7ab454'))
  // The troll lying on his back across the path: legs with feet up, belly, a ragged loincloth, an arm, moss.
  const hide = mat('#7a866a')
  c.ellipse(286, 172, 26, 8, hide)
  c.ellipse(282, 158, 24, 8, hide)
  c.ellipse(318, 168, 6, 12, mat('#6e7a5e')) // big feet sticking up
  c.ellipse(312, 150, 6, 12, mat('#6e7a5e'))
  c.ellipse(198, 164, 74, 24, hide)
  c.ellipse(204, 150, 44, 15, mat('#8a9678'), SOFT) // the round belly
  c.polygon([[246, 148], [264, 152], [266, 178], [258, 174], [252, 182], [246, 176]], mat('#6a5038'))
  c.line([247, 151], [264, 155], 1, mat('#4a3424'), FLAT)
  c.line([150, 150], [184, 140], 12, hide) // an arm flopped over the belly
  c.line([184, 140], [214, 148], 11, hide)
  c.ellipse(218, 149, 7, 6, mat('#8a9678'))
  speckle(c, rand, 220, { x0: 122, y0: 140, x1: 320, y1: 188 }, '#5a8a3a', (x, y) => ((x - 198) / 74) ** 2 + ((y - 164) / 24) ** 2 < 1 && y < 160 && x < 240)
  speckle(c, rand, 120, { x0: 122, y0: 140, x1: 320, y1: 188 }, '#7aa64a', (x, y) => ((x - 198) / 74) ** 2 + ((y - 164) / 24) ** 2 < 1 && y < 156 && x < 240)
  c.dots([[190, 142], [192, 141], [230, 144]], '#e86a7a') // little flowers in the moss
  // His head on the left: pointed ears, big nose, closed eyes and a snoring mouth with tusks.
  c.polygon([[96, 150], [108, 158], [104, 162]], hide)
  c.ellipse(124, 160, 24, 19, hide)
  c.ellipse(118, 152, 10, 8, mat('#8a9678'), SOFT)
  c.ellipse(110, 160, 8, 6, mat('#8a9a74'))
  c.line([116, 150], [124, 152], 1, mat('#3a4030'), FLAT)
  c.line([128, 150], [136, 152], 1, mat('#3a4030'), FLAT)
  c.ellipse(126, 168, 6, 4, mat('#3a1a1a'), FLAT)
  c.dots([[120, 165], [120, 164], [132, 165], [132, 164]], '#f0ece0')
  speckle(c, rand, 40, { x0: 104, y0: 142, x1: 140, y1: 152 }, '#5a8a3a', (x, y) => ((x - 124) / 24) ** 2 + ((y - 160) / 19) ** 2 < 1)
  // The snore: Zs drifting up, and leaves shaken loose from the trees.
  letterZ(c, 134, 136, 5, '#ffffff')
  letterZ(c, 144, 120, 7, '#ffffff')
  letterZ(c, 158, 100, 10, '#ffffff')
  for (let i = 0; i < 26; i++) {
    const x = between(rand, 30, 360)
    const y = between(rand, 30, 130)
    c.dots([[x, y], [x + 1, y], [x + 1, y + 1]], ['#a8d060', '#d8c050', '#78b048'][i % 3])
  }
}

/** Scene name (the event's "image" in events.json) -> the function that draws it. */
export const SCENES = {
  knight_grave: knightGrave,
  merchant,
  mine,
  orchard,
  pilgrims,
  pitfighter,
  rockslide,
  shrine,
  singing_graves: singingGraves,
  sleeping_giant: sleepingGiant,
}

/** Shared with group 5's scenes (scripts/event-art/group-5.mjs), so its people look like this group's. */
export { person }
