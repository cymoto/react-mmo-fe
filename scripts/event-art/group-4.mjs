/**
 * Quest event pictures, group 4: spear_wall, storm, stranger, tavern, tournament, troll_child,
 * troll_toll, watchtower, wishing_well and wolves. Each is 384 x 216 pixel art, light from the top left.
 *
 * How a scene is built, back to front (later shapes paint over earlier ones):
 *   1. a sky: a gradient through a few colours, dithered where two bands meet,
 *   2. far hills or mountains, hazier and closer to the sky's colour the further away they are,
 *   3. the ground, with textures (grass tufts, pebbles, cobbles),
 *   4. the buildings and props,
 *   5. the figures, with faces and clothing folds,
 *   6. weather and light (rain, fog, glows) on top.
 *
 * The shapes come from the shared Canvas in scripts/pixel-canvas.mjs. The helpers below this
 * comment are this group's own (skies, ridges, trees, figures). Random-looking details (where a
 * tuft of grass goes) come from noise(), which always gives the same answer for the same input,
 * so the pictures come out the same every time the script runs.
 */
import { material, tint } from '../pixel-canvas.mjs'
import { HEIGHT, WIDTH } from './pieces.mjs'

// ---------------------------------------------------------------------------
// Drawing options and colour helpers
// ---------------------------------------------------------------------------

/** `flat`: one colour, no shading or edge line. `plain`: shaded from the top left, but no edge line. */
const flat = { edge: false, flat: true }
const plain = { edge: false }

/** A material whose light side, shade and edge are the colours given (for hand-picked palettes). */
const shades = (base, light, shade, edge = shade) => ({ base, light, shade, edge })

/** Two colours mixed: t = 0 gives `a`, t = 1 gives `b`. */
const mix = (a, b, t) => {
  const channel = (hex, i) => parseInt(hex.slice(i, i + 2), 16)
  const mixed = [1, 3, 5].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t))
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** Pulls the pixel already at (x, y) part of the way toward a colour (for glows, haze and shadows). */
const tintPixel = (c, x, y, color, t) => {
  const old = c.pixels[y]?.[x]
  if (old) c.set(x, y, mix(old, color, t))
}

// ---------------------------------------------------------------------------
// Noise: random-looking numbers that are the same on every run
// ---------------------------------------------------------------------------

/** A number from 0 up to 1 that looks random but is always the same for the same x, y and seed. */
const noise = (x, y, seed = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Noise that changes smoothly along x, so it makes rolling hills instead of spikes. */
const smoothNoise = (x, seed, wavelength) => {
  const i = Math.floor(x / wavelength)
  const f = x / wavelength - i
  const ease = f * f * (3 - 2 * f)
  return noise(i, 0, seed) + (noise(i + 1, 0, seed) - noise(i, 0, seed)) * ease
}

/** Big smooth waves plus smaller bumps on top (like a real skyline of hills). */
const layered = (x, seed, wavelength) =>
  smoothNoise(x, seed, wavelength) * 0.6 + smoothNoise(x, seed + 1, wavelength / 2.3) * 0.28 + smoothNoise(x, seed + 2, wavelength / 5.1) * 0.12

/** A hill line: a function from x to the y of the hilltop there. */
const hills = (seed, baseY, height, wavelength) => (x) => baseY - height * layered(x, seed, wavelength)

/** The 4 x 4 Bayer pattern: a threshold for each pixel, used to blend two colours with a checker of dots. */
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
const bayer = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16

// ---------------------------------------------------------------------------
// Sky, ground and light
// ---------------------------------------------------------------------------

/** Fills a rectangle with one colour, pixel by pixel. */
const fill = (c, x0, y0, x1, y1, color) => {
  for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) c.set(x, y, color)
}

/**
 * A top-to-bottom gradient through a list of colours. Each colour gets a solid band, and where
 * two bands meet they're blended with the Bayer dot pattern (pixel art's way to blend without new colours).
 */
const gradient = (c, x0, y0, x1, y1, colors) => {
  for (let y = y0; y <= y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0)) * (colors.length - 1)
    const band = Math.min(colors.length - 2, Math.floor(t))
    const blend = Math.min(1, Math.max(0, (t - band - 0.5) * 2.5 + 0.5))
    for (let x = x0; x <= x1; x++) c.set(x, y, blend > bayer(x, y) ? colors[band + 1] : colors[band])
  }
}

/**
 * Fills from a hill line down to `bottom`. Slopes that climb to the right face the light (top left),
 * so they get a lit band under the top; `rim` is a one-pixel line along the very top.
 */
const ridge = (c, top, bottom, { base, lit, rim }) => {
  for (let x = 0; x < WIDTH; x++) {
    const y0 = Math.round(top(x))
    const climb = top(x - 2) - top(x + 2)
    const litDepth = lit && climb > 0.4 ? Math.min(40, climb * 7) : 0
    for (let y = y0; y <= bottom; y++) {
      const inLit = y - y0 < litDepth + bayer(x, y) * 3
      c.set(x, y, rim && y === y0 ? rim : inLit ? lit : base)
    }
  }
}

/** A soft round glow: pixels near the middle are pulled toward the colour, in dithered steps that fade out to the edge. */
const glow = (c, cx, cy, radius, color, strength = 0.5) => {
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      const closeness = 1 - Math.hypot(x - cx, y - cy) / radius
      if (closeness <= 0) continue
      const level = Math.floor(strength * closeness * closeness * 6 + bayer(x, y)) / 6
      if (level > 0) tintPixel(c, x, y, color, level)
    }
  }
}
/** How far a point is from the nearest part of a line drawn through a list of points. */
const distanceToPath = (x, y, points) => {
  let best = Infinity
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i]
    const [bx, by] = points[i + 1]
    const along = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * along), y - (ay + (by - ay) * along)))
  }
  return best
}

/** A glow along a line (like a lightning bolt's): strongest on the line, fading out to `radius` away. */
const glowAlong = (c, points, radius, color, strength) => {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  for (let y = Math.floor(Math.min(...ys) - radius); y <= Math.max(...ys) + radius; y++) {
    for (let x = Math.floor(Math.min(...xs) - radius); x <= Math.max(...xs) + radius; x++) {
      const closeness = 1 - distanceToPath(x, y, points) / radius
      if (closeness <= 0) continue
      const level = Math.floor(strength * closeness * closeness * 6 + bayer(x, y)) / 6
      if (level > 0) tintPixel(c, x, y, color, level)
    }
  }
}


/** A band of mist between two heights: thickest in the middle, fading out above and below. */
const mist = (c, y0, y1, color, strength) => {
  for (let y = y0; y <= y1; y++) {
    const middle = 1 - Math.abs((y - y0) / (y1 - y0) - 0.5) * 2
    for (let x = 0; x < WIDTH; x++) {
      const wisp = smoothNoise(x + y * 3, 41, 40)
      tintPixel(c, x, y, color, strength * Math.ceil(middle * wisp * 4) / 4)
    }
  }
}

/** Stars: single dots, some brighter with a small cross of light. */
const stars = (c, count, maxY, seed) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(noise(i, 1, seed) * WIDTH)
    const y = Math.floor(noise(i, 2, seed) * maxY)
    const bright = noise(i, 3, seed) > 0.85
    c.set(x, y, bright ? '#fffbe8' : '#b8c4e8')
    if (bright) c.dots([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#8a98c8')
  }
}

/** A fluffy cloud: overlapping puffs, each shaded lighter on its top left. */
const cloud = (c, x, y, width, mat) => {
  const puffs = [[-0.36, 0.1, 0.24], [-0.12, -0.12, 0.3], [0.16, -0.05, 0.27], [0.36, 0.12, 0.2], [0, 0.18, 0.4]]
  for (const [dx, dy, r] of puffs) c.ellipse(x + dx * width, y + dy * width * 0.5, r * width, r * width * 0.55, mat, plain)
}

/** Little tufts of grass (a 'v' of blades), bigger and more often near the bottom of the picture. */
const tufts = (c, y0, y1, colors, count, seed, avoid = () => false) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(noise(i, 4, seed) * WIDTH)
    const y = Math.floor(y0 + noise(i, 5, seed) ** 0.7 * (y1 - y0))
    if (avoid(x, y)) continue
    const color = colors[i % colors.length]
    const tall = 1 + Math.round(((y - y0) / Math.max(1, y1 - y0)) * 3)
    for (let h = 0; h < tall; h++) c.dots([[x, y - h], [x - 1 - Math.floor(h / 2), y - h - 1], [x + 1 + Math.floor(h / 2), y - h - 1]], color)
  }
}

/** Scattered single-pixel specks (pebbles, dirt, sparkles) inside a box, where `inside` says yes. */
const specks = (c, box, colors, count, seed, inside = () => true) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(box.x0 + noise(i, 6, seed) * (box.x1 - box.x0))
    const y = Math.floor(box.y0 + noise(i, 7, seed) * (box.y1 - box.y0))
    if (inside(x, y)) c.set(x, y, colors[i % colors.length])
  }
}

/** Slanted streaks of rain across the whole picture. `slant` is how far right each streak leans per pixel down. */
const rain = (c, count, slant, colors, seed) => {
  for (let i = 0; i < count; i++) {
    const x = noise(i, 8, seed) * (WIDTH + 80) - 40
    const y = noise(i, 9, seed) * HEIGHT
    const length = 5 + Math.floor(noise(i, 10, seed) * 7)
    for (let s = 0; s < length; s++) c.set(Math.round(x + s * slant), Math.round(y + s), colors[i % colors.length])
  }
}

// ---------------------------------------------------------------------------
// Scenery pieces: trees, rocks, stone, a road
// ---------------------------------------------------------------------------

/** A pine tree: a trunk and stacked, jagged triangles of needles, lit on the left. */
const pine = (c, x, base, height, mat, trunk = '#3a2a1e') => {
  fill(c, x - 1, base - height * 0.25, x + 1, base, trunk)
  const tiers = Math.max(3, Math.round(height / 12))
  for (let i = 0; i < tiers; i++) {
    const top = base - height + (i * height * 0.75) / tiers
    const bottom = top + height * 0.32
    const half = (height * 0.14 + i * height * 0.05) * 0.9
    c.polygon([[x, top], [x + half, bottom], [x + half * 0.4, bottom - 2], [x, bottom + 1], [x - half * 0.4, bottom - 2], [x - half, bottom]], mat, plain)
  }
}

/** A row of pines along a line, sizes varying, for a forest edge. */
const pineRow = (c, y, minH, maxH, gap, mat, seed) => {
  for (let x = -6, i = 0; x < WIDTH + 10; x += gap * (0.6 + noise(i, 11, seed) * 0.8), i++) {
    pine(c, Math.round(x), y + Math.round(noise(i, 12, seed) * 6), minH + noise(i, 13, seed) * (maxH - minH), mat, mat.shade)
  }
}

/** A leafy tree: a trunk with a crown of round clumps, each lit on its top left. */
const leafyTree = (c, x, base, size, leaves, bark) => {
  c.polygon([[x - size * 0.08, base], [x - size * 0.05, base - size * 0.6], [x + size * 0.05, base - size * 0.6], [x + size * 0.1, base]], bark, plain)
  const clumps = [[0, -0.95, 0.42], [-0.32, -0.72, 0.3], [0.32, -0.7, 0.32], [-0.15, -1.2, 0.3], [0.2, -1.15, 0.28], [0, -0.66, 0.3]]
  for (const [dx, dy, r] of clumps) c.ellipse(x + dx * size, base + dy * size, r * size, r * size * 0.85, leaves, plain)
}

/** A boulder: a shaded lump with a crack and a lit top. */
const boulder = (c, x, y, w, h, mat) => {
  c.ellipse(x, y, w, h, mat)
  c.line([x - w * 0.2, y - h * 0.1], [x + w * 0.1, y + h * 0.5], 1, shades(mat.edge, mat.edge, mat.edge), flat)
}

/**
 * Old stone blocks over a region: rows of blocks of uneven widths and shades, mortar lines between,
 * each block lit along its top and left and chipped at some corners. `inside(x, y)` says which
 * pixels belong to the wall, so it can follow any shape.
 */
const stoneBlocks = (c, box, inside, { base, light, shade, mortar }, rowHeight = 8, seed = 1) => {
  const blockWidth = (row, index) => 9 + Math.floor(noise(row, index + 1, seed) * 13)
  for (let y = Math.floor(box.y0); y <= box.y1; y++) {
    const row = Math.floor((y - box.y0) / rowHeight)
    const inRow = (y - box.y0) % rowHeight
    // Walk along the row block by block; each block is 9 to 21 pixels wide.
    let start = Math.floor(box.x0 - noise(row, 0, seed) * 12)
    let index = 0
    let width = blockWidth(row, index)
    for (let x = Math.floor(box.x0); x <= box.x1; x++) {
      while (x >= start + width) {
        start += width
        index++
        width = blockWidth(row, index)
      }
      if (!inside(x, y)) continue
      const inBlock = x - start
      const pick = noise(index, row, seed + 7)
      const tone = pick > 0.72 ? shade : pick < 0.18 ? mix(base, light, 0.5) : base
      const chipped = inBlock <= 2 && inRow <= 1 && pick > 0.55
      const isMortar = inRow === 0 || inBlock === 0 || chipped
      const color = isMortar ? mortar : inRow === 1 || inBlock === 1 ? light : inRow === rowHeight - 1 || inBlock === width - 1 ? shade : tone
      c.set(x, y, noise(x, y, seed) > 0.95 && !isMortar ? shade : color)
    }
  }
}
/**
 * Natural rock: the face is split into irregular chunks (each pixel belongs to the nearest of a
 * scatter of points, so the chunks get uneven many-sided shapes). Each chunk's top and left edges
 * catch the light and its bottom and right edges are dark cracks, so it reads as broken stone.
 */
const rockFace = (c, box, inside, { light, base, dark, crack }, seed = 1) => {
  const SIZE = 18
  const chunk = (x, y) => {
    const gx = Math.floor(x / SIZE)
    const gy = Math.floor(y / SIZE)
    let best = Infinity
    let id = 0
    for (let j = gy - 1; j <= gy + 1; j++) {
      for (let i = gx - 1; i <= gx + 1; i++) {
        const px = (i + noise(i, j, seed)) * SIZE
        const py = (j + noise(i, j, seed + 1)) * SIZE
        const distance = (x - px) ** 2 + ((y - py) * 1.5) ** 2
        if (distance < best) {
          best = distance
          id = i * 4096 + j
        }
      }
    }
    return id
  }
  for (let y = Math.floor(box.y0); y <= box.y1; y++) {
    for (let x = Math.floor(box.x0); x <= box.x1; x++) {
      if (!inside(x, y)) continue
      const here = chunk(x, y)
      const lit = chunk(x, y - 1) !== here || chunk(x - 1, y) !== here
      const cracked = chunk(x, y + 1) !== here || chunk(x + 1, y) !== here
      const tone = noise(here, 1, seed) > 0.6 ? dark : base
      c.set(x, y, cracked ? crack : lit ? light : noise(x, y, seed) > 0.92 ? dark : tone)
    }
  }
}


/** A road that narrows toward the horizon, with ruts and pebbles. Returns a test for "is this pixel on the road". */
const road = (c, farX, farY, farHalf, nearX, nearHalf, mat, seed) => {
  const points = [[farX - farHalf, farY], [farX + farHalf, farY], [nearX + nearHalf, HEIGHT], [nearX - nearHalf, HEIGHT]]
  c.polygon(points, mat, plain)
  const onRoad = (x, y) => {
    const t = (y - farY) / (HEIGHT - farY)
    const cx = farX + (nearX - farX) * t
    const half = farHalf + (nearHalf - farHalf) * t
    return y >= farY && Math.abs(x - cx) < half - 1
  }
  specks(c, { x0: 0, y0: farY, x1: WIDTH, y1: HEIGHT }, [mat.light, mat.shade, mat.edge], 900, seed, onRoad)
  return onRoad
}

// ---------------------------------------------------------------------------
// Figures. Each takes a spot on the ground (x, y), a size k (1 = about 60 pixels tall), and
// a facing s (1 = right, -1 = left). P(dx, dy) turns a point in the figure's own units into
// a point on the canvas, so the same figure can be drawn bigger, smaller or mirrored.
// ---------------------------------------------------------------------------

const placer = (x, y, k, s = 1) => (dx, dy) => [x + s * dx * k, y + dy * k]

const BONE = shades('#ddd6c0', '#f2ecd8', '#b4ab92', '#6e6654')
const SOCKET = '#16141c'

/** A skull facing us: a dome, dark sockets with a glowing dot in each, a nose hole and a row of teeth. */
const skull = (c, P, k, eye = '#7dffb0') => {
  const [hx, hy] = P(0, -52)
  c.ellipse(hx, hy, 6.5 * k, 7 * k, BONE)
  c.rect(hx - 4 * k, hy + 3 * k, hx + 4 * k, hy + 7 * k, BONE)
  for (const side of [-1, 1]) {
    c.ellipse(hx + side * 2.8 * k, hy, 1.8 * k, 2 * k, shades(SOCKET, SOCKET, SOCKET), flat)
    c.set(Math.round(hx + side * 2.8 * k), Math.round(hy), eye)
  }
  c.dots([[Math.round(hx), Math.round(hy + 3 * k)]], SOCKET)
  for (let tx = -3; tx <= 3; tx += 2) c.set(Math.round(hx + tx * k), Math.round(hy + 5.5 * k), SOCKET)
}

/** A skeleton's bare legs: thigh, knee knob, shin and foot, for each side. */
const boneLegs = (c, P, k) => {
  for (const side of [-1, 1]) {
    c.line(P(side * 3, -27), P(side * 4, -13), 2.2 * k, BONE)
    c.ellipse(...P(side * 4, -13), 1.6 * k, 1.6 * k, BONE)
    c.line(P(side * 4, -13), P(side * 4.5, -1), 2 * k, BONE)
    c.rect(...P(side * 4.5 - 2, -1), ...P(side * 4.5 + 2, 0), BONE)
  }
}

/** A skeleton's rib cage, spine and pelvis (seen when nothing covers its chest). */
const boneTorso = (c, P, k) => {
  c.line(P(0, -45), P(0, -27), 1.6 * k, BONE)
  for (let i = 0; i < 4; i++) c.line(P(-5 + i * 0.4, -42 + i * 3.4), P(5 - i * 0.4, -42 + i * 3.4), 1.3 * k, BONE)
  c.ellipse(...P(0, -27), 5 * k, 2.6 * k, BONE)
}

/** A round wooden shield with an iron rim and boss, and a painted stripe of the given colour. */
const shield = (c, cx, cy, r, paint) => {
  c.ellipse(cx, cy, r, r * 1.1, material('#5a5e6a'))
  c.ellipse(cx, cy, r - 2, r * 1.1 - 2, material('#7a5233'), plain)
  c.rect(cx - 2, cy - r + 2, cx + 2, cy + r - 2, material(paint), plain)
  c.ellipse(cx, cy, r * 0.28, r * 0.28, material('#9aa0aa'))
  c.dots([[Math.round(cx - r * 0.1), Math.round(cy - r * 0.1)]], '#e8ecf2')
}

/** A spear: a long shaft with a leaf-shaped iron head. */
const spear = (c, [x0, y0], [x1, y1]) => {
  c.line([x0, y0], [x1, y1], 2, shades('#7a5634', '#9a7448', '#54391f'), plain)
  const dx = (x1 - x0) / Math.hypot(x1 - x0, y1 - y0)
  const dy = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0)
  const tip = [x1 + dx * 9, y1 + dy * 9]
  c.polygon([[x1 - dy * 2.5, y1 + dx * 2.5], tip, [x1 + dy * 2.5, y1 - dx * 2.5], [x1 - dx * 2, y1 - dy * 2]], material('#b8bec8'))
}

/** A skeleton spearman standing guard, spear held upright (its shield is drawn separately, below). */
const spearmanBody = (c, x, y, k, helmet) => {
  const P = placer(x, y, k)
  boneLegs(c, P, k)
  boneTorso(c, P, k)
  spear(c, P(11, -6), P(12.5, -94))
  skull(c, P, k)
  if (helmet) ironCap(c, P, k)
}

/** A spearman's shield and the bony hand gripping the spear beside it (drawn after the bodies so shields overlap). */
const spearmanShield = (c, x, y, k, paint) => {
  const P = placer(x, y, k)
  shield(c, ...P(0, -30), 13.6 * k, paint)
  c.ellipse(...P(11.5, -38), 2.2 * k, 2 * k, BONE)
}

/** A rusty iron cap with a rim and a nose guard. */
const ironCap = (c, P, k) => {
  c.polygon([P(-7.5, -54), P(-6.5, -59.5), P(-3, -62), P(3, -62), P(6.5, -59.5), P(7.5, -54)], shades('#727684', '#9296a2', '#565a66', '#3a3e48'))
  c.rect(...P(-8, -55), ...P(8, -54), material('#565a66'), flat)
  c.line(P(0, -55), P(0, -50), 1.5 * k, material('#565a66'), flat)
  c.dots([P(-4, -58), P(3, -60), P(5, -56)], '#8a5a3a')
}

/** A bow: a curved stave drawn as short lines, with its string. */
const bow = (c, P, k, drawn) => {
  const wood = shades('#7a5634', '#9a7448', '#4a321c')
  const arc = [[12, -56], [15, -50], [16.5, -42], [15, -34], [12, -28]]
  for (let i = 0; i < arc.length - 1; i++) c.line(P(...arc[i]), P(...arc[i + 1]), 1.6 * k, wood, plain)
  const pull = drawn ? 4 : 11
  c.line(P(12, -56), P(pull, -42), 0.6, shades('#e8e0c8', '#e8e0c8', '#e8e0c8'), flat)
  c.line(P(pull, -42), P(12, -28), 0.6, shades('#e8e0c8', '#e8e0c8', '#e8e0c8'), flat)
  if (drawn) c.line(P(4, -42), P(22, -42), 0.8, shades('#c8b080', '#c8b080', '#c8b080'), flat)
}

/** A skeleton archer from the waist up (it stands behind battlements), bow drawn. */
const archerSkeleton = (c, x, y, k, s) => {
  const P = placer(x, y, k, s)
  boneTorso(c, P, k)
  c.line(P(-4, -44), P(4, -42), 2 * k, BONE)
  c.line(P(4, -42), P(14, -42), 2 * k, BONE)
  skull(c, P, k, '#ffd84a')
  bow(c, P, k, true)
}

/** A side-on wolf. `thin` adds rib lines; `snarl` opens its mouth to show teeth. */
const wolf = (c, x, y, k, s, { coat = '#8a8e96', snarl = false, head = 0 } = {}) => {
  const P = placer(x, y, k, s)
  const fur = shades(coat, tint(coat, 0.3), tint(coat, -0.3), tint(coat, -0.55))
  const far = shades(tint(coat, -0.3), tint(coat, -0.15), tint(coat, -0.45), tint(coat, -0.6))
  const belly = shades(tint(coat, 0.4), tint(coat, 0.5), tint(coat, 0.2), tint(coat, -0.2))
  const line = (from, to, width, mat) => c.line(P(...from), P(...to), width * k, mat)
  const paw = (px, mat) => c.ellipse(...P(px, -1), 3 * k, 1.6 * k, mat)
  // The legs on the far side, darker because they're in the body's shadow.
  line([-15, -26], [-19, -13], 4, far)
  line([-19, -13], [-15, -6], 3, far)
  line([-15, -6], [-16, 0], 2.6, far)
  paw(-15, far)
  line([19, -22], [21, -1], 3.4, far)
  paw(22, far)
  // The tail, hanging low.
  c.polygon([P(-24, -29), P(-31, -22), P(-35, -11), P(-32, -8), P(-28, -17), P(-22, -24)], fur)
  // A lean body: high shoulders, a dipped back, a deep chest and a belly tucked up (it's hungry).
  c.polygon([P(22, -30), P(14, -37), P(4, -34), P(-8, -32), P(-18, -33), P(-26, -29), P(-27, -22), P(-20, -18), P(-10, -21), P(0, -20), P(10, -15), P(19, -16), P(24, -24)], fur)
  c.polygon([P(-18, -20), P(-8, -22), P(2, -21), P(10, -16), P(18, -17), P(10, -19), P(0, -23), P(-10, -24)], belly, plain)
  for (let i = 0; i < 4; i++) line([-6 + i * 3.6, -30], [-7 + i * 3.6, -23], 0.7, shades(fur.shade, fur.shade, fur.shade))
  // Hackles: the fur on its shoulders standing up in tufts.
  for (let i = 0; i < 5; i++) c.polygon([P(4 + i * 3, -34 - (i % 2)), P(5.5 + i * 3, -38.5 - (i % 2)), P(7 + i * 3, -34.5)], fur, plain)
  // The near legs: a strong bent back leg and a straight front leg.
  c.polygon([P(-14, -30), P(-25, -28), P(-23, -15), P(-16, -15)], fur)
  line([-20, -15], [-15, -6], 3.4, fur)
  line([-15, -6], [-17, 0], 3, fur)
  paw(-16, fur)
  line([15, -22], [16, -1], 4, fur)
  paw(18, fur)
  // The head, held low and forward (head > 0 lowers it more): neck, ears, snout and a yellow eye.
  const h = head
  c.polygon([P(14, -36), P(22, -34), P(30, -26 + h), P(26, -18 + h), P(18, -18)], fur)
  c.polygon([P(23, -29 + h), P(24, -38 + h), P(28, -30 + h)], fur)
  c.polygon([P(27, -30 + h), P(30, -37 + h), P(31, -28 + h)], fur)
  c.dots([P(25, -33 + h), P(29, -32 + h)], fur.edge)
  c.ellipse(...P(29, -24 + h), 6.5 * k, 5.5 * k, fur)
  c.polygon([P(31, -27 + h), P(42, -23 + h), P(42, -20 + h), P(32, -18 + h)], fur)
  c.polygon([P(32, -20 + h), P(41, -20 + h), P(40, -18 + h), P(33, -17 + h)], belly, plain)
  c.ellipse(...P(42, -22.5 + h), 1.6 * k, 1.4 * k, material('#1a1a1e'), flat)
  c.line(P(29, -28 + h), P(34, -26.5 + h), 1, material('#2a2a30'), flat)
  c.rect(...P(31.5, -26 + h), ...P(33.5, -24.8 + h), material('#f0c030'), flat)
  c.set(...P(33.2, -25.2 + h), '#1a1a1e')
  if (!snarl) return
  // A snarl: the lip pulled back from a row of white teeth, and a lolling red tongue.
  c.polygon([P(32, -20 + h), P(41, -20 + h), P(40, -16 + h), P(33, -15 + h)], shades('#5a1a1e', '#7a2a2e', '#3a1014'), plain)
  for (let t = 33; t < 41; t += 1.6) c.set(...P(t, -19.6 + h), '#f2ecd8')
  c.rect(...P(34, -15.5 + h), ...P(36, -13 + h), material('#c84a5a'), flat)
}

// ---------------------------------------------------------------------------
// Wall of spears: skeleton spearmen lock shields across a mountain pass.
// ---------------------------------------------------------------------------

/** One side of the pass: a rock wall with layers in the stone, its inner face in light or shadow. */
const cliff = (c, side) => {
  const edge = (y) => (side < 0 ? 108 : 276) - side * Math.max(0, y - 60) * 0.1 + smoothNoise(y, 7 + side, 14) * 18 - 9
  const inWall = (x, y) => y < 196 && (side < 0 ? x < edge(y) : x > edge(y))
  const onFace = (x, y) => inWall(x, y) && Math.abs(x - edge(y)) < 20
  const box = { x0: 0, y0: 0, x1: WIDTH - 1, y1: 196 }
  // The left wall's inner face points away from the light (shadow); the right wall's faces it.
  const outer = side < 0 ? { light: '#6e6c7a', base: '#5a5866', dark: '#4e4c5a', crack: '#33313e' } : { light: '#9c9aa8', base: '#7e7c8a', dark: '#706e7c', crack: '#4a4856' }
  const face = side < 0 ? { light: '#545260', base: '#42404e', dark: '#3a3846', crack: '#28262f' } : { light: '#b4b2be', base: '#94929e', dark: '#868490', crack: '#5a5866' }
  rockFace(c, box, (x, y) => inWall(x, y) && !onFace(x, y), outer, 11 + side)
  rockFace(c, box, onFace, face, 13 + side)
  // Moss and grass clinging to the ledges.
  specks(c, box, ['#5f8a45', '#4a7436', '#7aa64f'], 500, 17 + side, (x, y) => inWall(x, y) && c.pixels[y][x] === (side < 0 ? outer.light : outer.light) && noise(x >> 3, y >> 3, 5) > 0.55)
}

/** The pass's sky, the hazy mountains seen through it, and the grass and road on its floor. */
const passBackdrop = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 150, ['#6e9cc8', '#8fb6da', '#b2cfe6', '#d4e4ec'])
  cloud(c, 196, 34, 70, shades('#eef4f8', '#ffffff', '#c8d8e6'))
  ridge(c, hills(5, 112, 50, 60), 150, { base: '#8aa0bc', lit: '#a4b8d0', rim: '#c4d2e2' })
  mist(c, 96, 136, '#d4e4ec', 0.35)
  ridge(c, hills(9, 134, 20, 40), 150, { base: '#6f8a74', lit: '#86a084' })
  gradient(c, 0, 140, WIDTH - 1, HEIGHT - 1, ['#6c9a4c', '#5a8a3e', '#4a7832', '#3c6428'])
  const onRoad = road(c, 192, 140, 16, 196, 86, shades('#9a7a52', '#b4946a', '#7a5c3a', '#5a4228'), 21)
  tufts(c, 142, HEIGHT, ['#7aaa52', '#3a6026', '#8abc5e'], 320, 22, onRoad)
  return onRoad
}

const spearWall = (c) => {
  passBackdrop(c)
  // A second rank behind the first: only their skulls and spear points show over the shields.
  for (let i = 0; i < 4; i++) spearmanBody(c, 150 + i * 30, 158, 0.95, true)
  const front = [118, 150, 182, 214, 246]
  const paints = ['#a8322e', '#3a5a9a', '#e2b848', '#3a5a9a', '#a8322e']
  front.forEach((x, i) => spearmanBody(c, x + 9, 184, 1.25, i % 2 === 0))
  front.forEach((x, i) => spearmanShield(c, x + 9, 184, 1.25, paints[i]))
  cliff(c, -1)
  cliff(c, 1)
  boulder(c, 72, 204, 20, 11, shades('#6e6c7a', '#8e8c9a', '#54525e', '#3a3844'))
  boulder(c, 318, 208, 24, 12, shades('#7e7c8a', '#9c9aa8', '#605e6c', '#44424e'))
  // A fallen soldier's bones in the grass: a rib, a thigh bone, a skull.
  c.line([92, 200], [110, 196], 2.4, BONE)
  c.ellipse(116, 196, 4, 3.4, BONE)
  c.dots([[115, 196], [118, 196]], SOCKET)
}

// ---------------------------------------------------------------------------
// Storm on the pass: lightning, sideways rain, and a dark cave off the trail.
// ---------------------------------------------------------------------------

/** A jagged lightning bolt from (x, y) down to the ground, with a side branch and a blue glow. */
const lightning = (c, points) => {
  glowAlong(c, points, 30, '#8a9cff', 0.55)
  for (let i = 0; i < points.length - 1; i++) {
    c.line(points[i], points[i + 1], 3, shades('#c8d4ff', '#c8d4ff', '#c8d4ff'), flat)
    c.line(points[i], points[i + 1], 1.2, shades('#ffffff', '#ffffff', '#ffffff'), flat)
  }
}

/** A mountain peak with its left face in light and right face in shadow, and a snow cap. */
const peak = (c, x, top, half, base, lit, dark, snow) => {
  c.polygon([[x, top], [x - half, base], [x + half * 0.15, base]], material(lit), flat)
  c.polygon([[x, top], [x + half * 0.15, base], [x + half, base]], material(dark), flat)
  if (snow) c.polygon([[x, top], [x - half * 0.22, top + half * 0.28], [x - 2, top + half * 0.2], [x + half * 0.1, top + half * 0.3], [x + half * 0.2, top + half * 0.22]], material(snow), flat)
}

/** The cliff on the right with the cave in it: a black mouth under a lit stone brow. */
const caveCliff = (c) => {
  const outline = [[244, 216], [256, 132], [282, 100], [322, 74], [384, 60], [384, 216]]
  c.polygon(outline, material('#2a2e4a'), flat)
  const inCliff = (x, y) => c.pixels[y][x] === '#2a2e4a'
  rockFace(c, { x0: 244, y0: 60, x1: 383, y1: 215 }, inCliff, { light: '#3e4670', base: '#2a2e4a', dark: '#232740', crack: '#161a2c' }, 4)
  // The cave mouth: a rough stone arch lit by the lightning, and the black inside.
  c.ellipse(322, 160, 36, 32, shades('#3e4668', '#5a6494', '#2a304a', '#1c2034'))
  c.ellipse(322, 166, 28, 26, shades('#05050a', '#05050a', '#05050a'), flat)
  fill(c, 294, 166, 350, 194, '#05050a')
  for (const [x, y] of [[300, 138], [338, 136], [292, 156], [352, 154]]) c.ellipse(x, y, 6, 3.5, shades('#4a5480', '#6a76a8', '#323a5a'), plain)
  c.polygon([[288, 194], [358, 194], [366, 202], [280, 202]], shades('#2a2e48', '#3a4064', '#1c2034'), plain)
  // A faint glint deep inside: something's eyes, or water.
  c.dots([[318, 176], [326, 176]], '#3a4064')
}

/** The wet trail: dark stone with puddles that catch the lightning's light. */
const wetTrail = (c) => {
  gradient(c, 0, 150, WIDTH - 1, HEIGHT - 1, ['#1e2a2e', '#18232a', '#121c22'])
  c.polygon([[180, 150], [212, 150], [300, 200], [310, 216], [110, 216], [150, 180]], shades('#363a48', '#4a4e60', '#262a36'), plain)
  for (const [x, y, w] of [[170, 196, 22], [230, 182, 14], [200, 206, 18]]) {
    c.ellipse(x, y, w, 3, shades('#5a6aa8', '#8a9ad8', '#3a4a80'), flat)
    c.rect(x - w * 0.5, y, x + w * 0.2, y, shades('#c8d4ff', '#c8d4ff', '#c8d4ff'), flat)
  }
  tufts(c, 152, HEIGHT, ['#2e4038', '#3c5248'], 180, 31)
}

const storm = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 150, ['#0a0c1e', '#121634', '#1c2246', '#262e56'])
  stars(c, 30, 40, 3)
  for (const [x, y, w] of [[60, 22, 110], [170, 12, 120], [300, 20, 130], [110, 50, 90]]) cloud(c, x, y, w, shades('#262c4c', '#3a4270', '#181c34'))
  lightning(c, [[214, 0], [204, 22], [222, 40], [210, 62], [230, 84], [222, 100]])
  lightning(c, [[222, 40], [244, 52], [240, 64]])
  peak(c, 70, 64, 90, 150, '#2c3462', '#1a1f3c', '#6a78b0')
  peak(c, 190, 80, 70, 150, '#3a4478', '#1e2444', '#8a98d0')
  peak(c, 20, 96, 60, 150, '#242a50', '#161a34')
  wetTrail(c)
  caveCliff(c)
  rain(c, 520, -0.7, ['#5a70b8', '#8aa0e0', '#4a5c98'], 33)
  // Grass on the left blown flat by the wind, every blade leaning the same way as the rain.
  for (const gx of [24, 60, 96]) for (let i = 0; i < 5; i++) c.line([gx + i * 3, 214], [gx + i * 3 - 14, 200 + i], 1.5, shades('#2e4a3c', '#3e5e4c', '#1e3028'), plain)
}

// ---------------------------------------------------------------------------
// Wounded stranger: a man in a torn cloak slumped against a milestone.
// ---------------------------------------------------------------------------

/** Rolling green farmland under a clear sky, with a road running away to the horizon. */
const countryside = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 130, ['#5e96cc', '#7aaedc', '#9cc4e4', '#c4dcea'])
  cloud(c, 80, 32, 80, shades('#f4f8fc', '#ffffff', '#cfdcea'))
  cloud(c, 290, 22, 60, shades('#f4f8fc', '#ffffff', '#cfdcea'))
  ridge(c, hills(12, 112, 26, 70), 130, { base: '#8aa8b4', lit: '#a2bcc4', rim: '#b8ccd2' })
  ridge(c, hills(13, 124, 16, 50), 135, { base: '#6a9468', lit: '#80aa78' })
  // A farmhouse on the far hill.
  c.rect(318, 110, 334, 120, shades('#c8b494', '#dccaa8', '#a8967a'), plain)
  c.polygon([[315, 111], [326, 102], [337, 111]], material('#8a4a34'), plain)
  for (let i = 0; i < 9; i++) leafyTree(c, 20 + i * 44 + noise(i, 1, 14) * 16, 130, 18 + noise(i, 2, 14) * 8, shades('#3e6a3e', '#56844a', '#2a4c2e'), material('#4a3624'))
  gradient(c, 0, 128, WIDTH - 1, HEIGHT - 1, ['#6a9e4a', '#5c903e', '#4c7e34', '#3e6c2a'])
  // Rows of a ploughed field on the left, getting wider apart as they come closer.
  for (let row = 0; row < 7; row++) {
    const y = 134 + row * row * 1.6
    c.line([0, y], [120 - row * 6, y - 2], 1 + row * 0.3, shades('#7a8a3e', '#7a8a3e', '#7a8a3e'), flat)
  }
  // A split-rail fence running along the field's edge.
  for (let x = 4; x < 130; x += 18) c.rect(x, 144 - x * 0.05, x + 1, 152 - x * 0.05, material('#6a4a2e'), flat)
  for (const dy of [146, 150]) c.line([4, dy], [130, dy - 6], 1, material('#7a5634'), flat)
  const onRoad = road(c, 196, 128, 8, 150, 70, shades('#a08458', '#b89c70', '#806640', '#5e4a2e'), 15)
  for (const side of [-1, 1]) c.line([196 + side * 3, 130], [150 + side * 34, 216], 1.5, shades('#7a6040', '#7a6040', '#7a6040'), flat)
  tufts(c, 130, HEIGHT, ['#80b056', '#3a6226', '#94c264'], 340, 16, onRoad)
  return onRoad
}

/** A milestone: a stone with a rounded top, a carved number, cracks and moss. */
const milestone = (c, x, y) => {
  const stone = shades('#9a968c', '#bab6aa', '#77746c', '#4e4c46')
  c.ellipse(x, y - 52, 18, 12, stone)
  c.rect(x - 18, y - 52, x + 18, y, stone)
  c.ellipse(x, y - 52, 16, 10, shades('#9a968c', '#bab6aa', '#9a968c'), plain)
  fill(c, x - 16, y - 52, x - 13, y - 1, '#b2aea2')
  fill(c, x + 14, y - 50, x + 16, y - 1, '#86827a')
  // The carved number XII, cut into the stone (dark) with a lit lower lip.
  const carve = shades('#4e4c46', '#4e4c46', '#4e4c46')
  for (const [x0, y0, x1, y1] of [[-10, -44, -4, -32], [-4, -44, -10, -32], [0, -44, 0, -32], [5, -44, 5, -32]]) c.line([x + x0, y + y0], [x + x1, y + y1], 1.5, carve, flat)
  fill(c, x - 11, y - 30, x + 6, y - 30, '#bab6aa')
  c.line([x + 6, y - 22], [x + 11, y - 10], 1, carve, flat)
  c.line([x + 11, y - 10], [x + 9, y - 4], 1, carve, flat)
  specks(c, { x0: x - 18, y0: y - 16, x1: x + 18, y1: y }, ['#5a7a3a', '#6e8e44'], 120, 18)
}

/** The stranger: sitting against the stone, legs out, one hand pressed to a bleeding side. */
const stranger = (c, x, y, k) => {
  const P = placer(x, y, k)
  const cloak = shades('#6a4a34', '#84603f', '#4c3424', '#36241a')
  const tunic = shades('#4e6282', '#6a7ea0', '#3a4a66', '#2a364c')
  const skin = shades('#d29a72', '#e8b48c', '#b07a56', '#8a5a3c')
  const hair = shades('#3a2618', '#523624', '#2a1a10')
  const boots = shades('#3a2a1e', '#54402c', '#281c14')
  const crease = (from, to, color) => c.line(P(...from), P(...to), Math.max(1, k * 0.8), shades(color, color, color), flat)
  // His legs stretched out along the grass, boots up; the near leg is lighter.
  c.line(P(-4, -6), P(-40, -4), 7 * k, shades('#4e4638', '#685e4a', '#3a3428'))
  c.line(P(-2, -2), P(-36, 2), 7 * k, shades('#5a5040', '#746a54', '#423a2e'))
  crease([-20, -3], [-24, 1], '#3a3428')
  c.polygon([P(-47, -11), P(-40, -10), P(-38, -1), P(-49, -1)], boots)
  c.polygon([P(-43, -5), P(-36, -4), P(-34, 5), P(-45, 5)], boots)
  // The cloak and its hood, spread on the ground behind him, the hem torn into rags.
  c.polygon([P(-2, -46), P(14, -42), P(18, -2), P(14, 4), P(10, 0), P(6, 5), P(2, 1), P(-4, 4), P(-8, -2), P(-12, -36)], cloak)
  c.polygon([P(-10, -52), P(4, -56), P(10, -46), P(-2, -42)], cloak)
  for (const fx of [2, 8, 13]) crease([fx - 2, -38], [fx, -4], cloak.shade)
  c.polygon([P(9, -20), P(13, -22), P(12, -16)], shades('#2a3a24', '#2a3a24', '#2a3a24'), flat)
  // His body: a tunic slumped against the stone, the wound bleeding through it.
  c.polygon([P(-10, -38), P(6, -38), P(8, -6), P(-8, -6)], tunic)
  crease([-6, -34], [-4, -10], tunic.shade)
  crease([3, -34], [4, -10], tunic.shade)
  c.rect(...P(-9, -12), ...P(7, -10), shades('#5a3a22', '#74502e', '#3e2614'), plain)
  c.ellipse(...P(-1, -19), 6 * k, 5 * k, shades('#9a2626', '#b83a34', '#741a1c'), plain)
  for (const [dx, dy] of [[-4, -13], [-2, -11], [1, -13]]) c.rect(...P(dx, dy), ...P(dx + 0.7, dy + 1.4), material('#741a1c'), flat)
  // The near arm comes across, hand pressed to the wound; the far arm lies limp.
  c.line(P(-9, -35), P(-12, -21), 4.5 * k, cloak)
  c.line(P(-12, -21), P(-3, -19), 4.5 * k, cloak)
  c.ellipse(...P(-1, -19), 3 * k, 2.6 * k, skin)
  c.line(P(6, -35), P(12, -13), 4.5 * k, cloak)
  c.ellipse(...P(12, -11), 2.6 * k, 2.2 * k, skin)
  // His head, tipped back against the stone: hair, a beard, eyes shut tight and a grimace.
  c.ellipse(...P(-2, -46), 6.5 * k, 7 * k, skin)
  c.polygon([P(-9, -50), P(-6, -56), P(2, -57.5), P(6, -50), P(3, -52.5), P(-4, -52.5)], hair)
  c.polygon([P(-8.5, -44), P(4.5, -44), P(2, -37.5), P(-2, -36), P(-6, -38)], hair)
  crease([-6, -47.5], [-4, -47], '#2a1a10')
  crease([0.5, -47], [2.5, -47.5], '#2a1a10')
  crease([-5, -49.5], [-3.5, -49], '#2a1a10')
  crease([-3, -42], [0, -42.5], '#6a2a1e')
  c.ellipse(...P(-2, -45), 1.2 * k, 1.4 * k, shades('#c08460', '#c08460', '#c08460'), flat)
  crease([-7, -51], [-5, -52], '#f2c49c')
}

/** A cart wheel, broken off and lying in the grass: a rim, a hub and spokes. */
const brokenWheel = (c, x, y, r) => {
  const wood = shades('#7a5634', '#9a7448', '#54391f', '#3a2614')
  c.ellipse(x, y, r, r * 0.45, wood)
  c.ellipse(x, y, r - 3, r * 0.45 - 2, shades('#5c903e', '#5c903e', '#5c903e'), flat)
  for (let a = 0; a < 6; a++) c.line([x, y], [x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r * 0.45 - 2)], 1.5, wood, plain)
  c.ellipse(x, y, 3, 2, material('#5a5e6a'))
}

const strangerScene = (c) => {
  const onRoad = countryside(c)
  brokenWheel(c, 92, 192, 20)
  // A cart track turning off the road into the grass, where the skeletons drove his cart away.
  for (const side of [-1, 1]) c.line([150 + side * 3, 176], [60 + side * 4, 150], 1.5, shades('#4c7e34', '#4c7e34', '#4c7e34'), flat)
  milestone(c, 318, 186)
  stranger(c, 286, 190, 1.4)
  c.ellipse(350, 196, 7, 5, shades('#7a5a3a', '#94704a', '#5a3e26'))
  c.line([346, 192], [354, 190], 1, material('#3e2a18'), flat)
  for (const [x, y, color] of [[40, 160, '#e8d84a'], [350, 204, '#f2f2f2'], [360, 170, '#d86aa8'], [24, 205, '#e8d84a'], [232, 150, '#f2f2f2']]) {
    if (!onRoad(x, y)) c.dots([[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], color)
  }
  // Two crows circling far off over the fields.
  for (const [bx, by] of [[140, 60], [158, 52]]) c.dots([[bx - 2, by - 1], [bx - 1, by], [bx, by], [bx + 1, by], [bx + 2, by - 1]], '#2a2a34')
}

// ---------------------------------------------------------------------------
// The Last Lantern: a tavern by the sea at night, its windows bright.
// ---------------------------------------------------------------------------

/** The night sea behind the tavern, with the moon's path on the water and a moored ship. */
const nightSea = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 126, ['#070a1c', '#0e1632', '#18244a', '#24345a'])
  stars(c, 130, 110, 7)
  c.ellipse(316, 34, 13, 13, shades('#f4eec8', '#fffbe0', '#d8d0a4'), flat)
  c.ellipse(322, 30, 12, 12, shades('#0e1632', '#0e1632', '#0e1632'), flat)
  glow(c, 314, 36, 34, '#8aa0d0', 0.15)
  gradient(c, 0, 118, WIDTH - 1, 146, ['#162444', '#101c36', '#0c1628'])
  for (let y = 120; y < 146; y += 3) c.line([300 + noise(y, 0, 2) * 10, y], [316 + noise(y, 1, 2) * 14, y], 1, shades('#c8c8a8', '#c8c8a8', '#c8c8a8'), flat)
  // A moored ship far off: a dark hull and two bare masts.
  c.polygon([[30, 120], [90, 120], [82, 126], [36, 126]], material('#0a0e1a'), flat)
  for (const mx of [48, 70]) c.rect(mx, 86, mx + 1, 120, material('#0a0e1a'), flat)
  c.line([48, 92], [70, 92], 1, material('#0a0e1a'), flat)
  c.set(70, 86, '#ffd36a')
}

/** A lit window: warm glass in a wooden frame, split by cross bars, with light spilling around it. */
const litWindow = (c, x, y, w, h, drinkers = false) => {
  glow(c, x + w / 2, y + h / 2, w * 1.5, '#ffb84a', 0.35)
  c.rect(x - 2, y - 2, x + w + 1, y + h + 1, material('#2a1a10'), flat)
  gradient(c, x, y, x + w - 1, y + h - 1, ['#fff0b0', '#ffd36a', '#f0a23a'])
  // Sailors inside, dicing at a table: dark heads and shoulders against the warm glass.
  if (drinkers) {
    for (const [hx, r] of [[x + 4, 2.6], [x + w - 5, 2.8]]) {
      c.ellipse(hx, y + h - 9, r, r, material('#6a3a18'), flat)
      c.ellipse(hx, y + h - 2, r + 2.4, 4, material('#6a3a18'), flat)
    }
    c.rect(x, y + h - 3, x + w - 1, y + h - 1, material('#5a3014'), flat)
  }
  c.rect(x + w / 2 - 1, y, x + w / 2, y + h - 1, material('#3a2414'), flat)
  c.rect(x, y + h / 2 - 1, x + w - 1, y + h / 2, material('#3a2414'), flat)
  c.rect(x - 3, y + h + 2, x + w + 2, y + h + 3, material('#4a3424'), flat)
}

/** The tavern itself: plaster between dark beams, a tiled roof, a chimney with smoke, an open door. */
const tavernBuilding = (c) => {
  const plaster = shades('#6e6250', '#85775f', '#574c3e')
  c.rect(110, 96, 290, 176, plaster, plain)
  const beam = material('#2e1e12')
  for (const bx of [110, 150, 200, 250, 288]) c.rect(bx, 96, bx + 2, 176, beam, flat)
  c.rect(110, 134, 290, 136, beam, flat)
  for (const [x0, x1] of [[112, 150], [252, 288]]) c.line([x0, 136], [x1, 176], 2, beam, flat)
  // The roof: rows of tiles, each row a little lighter on top, overhanging the walls.
  c.polygon([[96, 98], [144, 48], [256, 48], [304, 98]], shades('#6a2a24', '#8a3a30', '#4a1c18'), plain)
  for (let y = 54; y < 98; y += 6) {
    const half = 56 + (y - 48) * 0.96
    c.line([200 - half, y], [200 + half, y], 1, shades('#3a1410', '#3a1410', '#3a1410'), flat)
    for (let x = 200 - half; x < 200 + half; x += 8) c.set(Math.round(x + (y % 12 ? 4 : 0)), y + 1, '#3a1410')
  }
  // The chimney and its smoke drifting up and to the right.
  c.rect(232, 26, 246, 56, shades('#5a5660', '#76727e', '#3e3a44'))
  c.rect(229, 24, 249, 28, material('#4a4650'), plain)
  for (let i = 0; i < 6; i++) c.ellipse(242 + i * 9, 18 - i * 3, 5 + i, 4 + i * 0.6, shades('#4a5470', '#5c6684', '#384058'), plain)
  // Windows upstairs and down, and the open door with light pouring out.
  for (const wx of [122, 214, 262]) litWindow(c, wx, 106, 18, 18)
  for (const wx of [122, 262]) litWindow(c, wx, 146, 18, 18, true)
  c.rect(176, 140, 198, 176, material('#2a1a10'), flat)
  gradient(c, 178, 142, 196, 176, ['#fff0b0', '#ffc860', '#e89a34'])
  c.polygon([[178, 142], [186, 145], [186, 176], [178, 176]], shades('#5a3a20', '#74502e', '#3e2614'), plain)
  // Light from the door spilling across the ground toward us.
  c.polygon([[178, 177], [198, 177], [224, 216], [160, 216]], shades('#8a6a3a', '#8a6a3a', '#8a6a3a'), flat)
}

/** The hanging sign: an iron bracket with a lit lantern, the tavern's namesake. */
const lanternSign = (c) => {
  c.line([290, 112], [320, 112], 2, material('#2a2a30'), flat)
  c.line([292, 120], [304, 112], 1.5, material('#2a2a30'), flat)
  glow(c, 316, 128, 26, '#ffc860', 0.4)
  c.line([316, 112], [316, 118], 1, material('#2a2a30'), flat)
  c.polygon([[310, 120], [322, 120], [324, 124], [308, 124]], material('#3a3a40'), plain)
  c.rect(310, 124, 322, 136, shades('#ffd36a', '#fff0b0', '#f0a23a'), plain)
  c.rect(315, 124, 316, 136, material('#3a3a40'), flat)
  c.polygon([[308, 136], [324, 136], [320, 140], [312, 140]], material('#3a3a40'), plain)
}

const tavern = (c) => {
  nightSea(c)
  gradient(c, 0, 144, WIDTH - 1, HEIGHT - 1, ['#202a26', '#1a2420', '#141c1a'])
  tufts(c, 146, HEIGHT, ['#2a3a30', '#34483a'], 220, 8)
  tavernBuilding(c)
  lanternSign(c)
  // Barrels by the door and a bench under the window, caught in the warm light.
  for (const bx of [214, 228]) c.ellipse(bx, 170, 7, 9, shades('#6a4424', '#8a5c34', '#4a2e18'))
  for (const bx of [214, 228]) for (const dy of [-4, 3]) c.rect(bx - 7, 170 + dy, bx + 7, 170 + dy, material('#3a3a42'), flat)
  c.rect(118, 170, 146, 172, material('#4a3020'), plain)
  for (const lx of [120, 144]) c.rect(lx, 172, lx + 1, 177, material('#3a2414'), flat)
  // Stepping stones up to the door, lit by its glow.
  for (const [sx, sy, r] of [[188, 182, 5], [184, 192, 6], [194, 203, 7], [186, 213, 8]]) c.ellipse(sx, sy, r, r * 0.45, shades('#a08458', '#c8a870', '#7a6040', '#4a3a26'))
  glow(c, 188, 186, 60, '#ffb84a', 0.18)
}

// ---------------------------------------------------------------------------
// Tournament of bones: a skeleton champion in rusted armour in a ruined castle yard.
// ---------------------------------------------------------------------------

/** A ruined tower: stone blocks, broken teeth along the top, an arrow slit, and a torn banner. */
const ruinedTower = (c, x0, x1, top, banner) => {
  const broken = (x) => top + Math.round(noise(Math.floor((x - x0) / 7), 0, x0) * 16) + ((Math.floor((x - x0) / 7) % 2) * 6)
  const inside = (x, y) => x >= x0 && x <= x1 && y >= broken(x) && y <= 160
  const lit = { base: '#8a8894', light: '#a6a4b0', shade: '#76747f', mortar: '#545260' }
  const dark = { base: '#62606c', light: '#72707c', shade: '#545260', mortar: '#3e3c48' }
  const mid = Math.round(x0 + (x1 - x0) * 0.55)
  stoneBlocks(c, { x0, y0: top, x1, y1: 160 }, (x, y) => inside(x, y) && x < mid, lit, 8, x0)
  stoneBlocks(c, { x0, y0: top, x1, y1: 160 }, (x, y) => inside(x, y) && x >= mid, dark, 8, x0)
  // An arrow slit and a gaping hole where blocks have fallen out.
  c.rect(mid - 9, top + 36, mid - 7, top + 52, material('#1e1c24'), flat)
  c.polygon([[mid + 4, top + 70], [mid + 16, top + 64], [mid + 20, top + 80], [mid + 8, top + 86]], material('#2a2832'), flat)
  // Ivy creeping up from the ground.
  specks(c, { x0, y0: top + 40, x1, y1: 160 }, ['#4a6a34', '#5e8240', '#3a5428'], 360, x0 + 3, (x, y) => inside(x, y) && noise(x >> 2, y >> 2, 9) > 0.5 && y > top + 40 + (x - x0) * 0.6)
  if (!banner) return
  c.rect(mid - 1, top - 34, mid, broken(mid), material('#4a3a2a'), flat)
  c.polygon([[mid + 1, top - 32], [mid + 26, top - 30], [mid + 22, top - 24], [mid + 27, top - 18], [mid + 12, top - 20], [mid + 6, top - 15], [mid + 1, top - 16]], shades(banner, tint(banner, 0.25), tint(banner, -0.3)), plain)
}

/** The skeleton champion in rusty plate: a visored helm with a ragged plume, lance levelled at us. */
const champion = (c, x, y, k) => {
  const P = placer(x, y, k)
  const rust = shades('#8a6a52', '#a68668', '#6a4c38', '#3e2c22')
  const iron = shades('#76767e', '#9a9aa2', '#56565e', '#36363e')
  const red = shades('#9a2a26', '#b83a34', '#6a1a18')
  boneLegs(c, P, k)
  for (const side of [-1, 1]) c.polygon([P(side * 4.5 - 2.6, -12), P(side * 4.5 + 2.6, -12), P(side * 4.5 + 2.2, -2), P(side * 4.5 - 2.2, -2)], rust)
  // The breastplate with its middle ridge, the skirt of plates below, and big round shoulder guards.
  c.polygon([P(-8, -47), P(8, -47), P(9, -27), P(-9, -27)], iron)
  c.line(P(0, -46), P(0, -30), 1, material(iron.shade), flat)
  specks(c, { x0: x - 10 * k, y0: y - 47 * k, x1: x + 10 * k, y1: y - 27 * k }, ['#a0582e', '#7a3e1e', '#8a4a26'], 90, 61, (px, py) => [iron.base, iron.light].includes(c.pixels[py]?.[px]))
  c.polygon([P(-9, -29), P(9, -29), P(10, -21), P(-10, -21)], rust)
  c.line(P(-9.5, -25), P(9.5, -25), 1, material(rust.edge), flat)
  for (const side of [-1, 1]) c.ellipse(...P(side * 9.5, -45), 5 * k, 4 * k, rust)
  // The helm: a rounded pot with a slit visor, breathing holes and a ragged red plume.
  c.polygon([P(-3, -63), P(4, -70), P(10, -72), P(6, -67), P(13, -66), P(7, -64), P(11, -60), P(4, -61)], red, plain)
  c.ellipse(...P(0, -55), 8 * k, 9 * k, iron)
  c.rect(...P(-6.5, -56.5), ...P(6.5, -55), material('#14121a'), flat)
  for (const side of [-1, 1]) c.rect(...P(side * 3 - 0.5, -56.2), ...P(side * 3 + 0.5, -55.5), material('#7dffb0'), flat)
  for (const [dx, dy] of [[2, -51], [4, -51], [3, -49]]) c.set(...P(dx, dy), '#14121a')
  c.rect(...P(-5, -61), ...P(-3.5, -60), material('#c8c8d0'), flat)
  // The lance, striped in faded red and white, held under the arm and pointed down at the party.
  const tail = P(20, -46)
  const tip = P(-62, -14)
  const at = (u) => [tail[0] + (tip[0] - tail[0]) * u, tail[1] + (tip[1] - tail[1]) * u]
  c.line(at(0), at(1), 4 * k, shades('#c8bca4', '#e0d6c0', '#9a8e78'))
  for (let t = 0.32; t < 0.92; t += 0.15) c.line(at(t), at(t + 0.07), 4 * k, shades('#8a3a30', '#a84a3e', '#6a2a22'), plain)
  c.polygon([at(0.92), [tip[0] - 2, tip[1] + 1], at(0.97)], material('#9a9aa2'))
  // The cone guard over his hand, and his bony forearm.
  c.polygon([at(0.18), P(-6, -42), P(-2, -30), at(0.3)], rust)
  c.line(P(8, -42), P(2, -37), 3 * k, BONE)
  // A dented heater shield on the far arm, its paint mostly gone.
  c.polygon([P(10, -47), P(23, -47), P(23, -35), P(16.5, -26), P(10, -35)], shades('#4a5a7a', '#62749a', '#34405a', '#222a3a'))
  c.line(P(16.5, -46), P(16.5, -28), 1.2 * k, material('#e2b848'), flat)
  c.line(P(11, -40), P(22, -40), 1.2 * k, material('#e2b848'), flat)
  c.dots([P(19, -43), P(20, -42)], '#2a3448')
}

/** A smaller skeleton knight watching from the side of the yard, lance upright. */
const squire = (c, x, y) => {
  const P = placer(x, y, 0.7)
  boneLegs(c, P, 0.7)
  boneTorso(c, P, 0.7)
  spear(c, P(8, -4), P(9, -86))
  skull(c, P, 0.7)
  c.polygon([P(-7.5, -53), P(-6, -59), P(0, -61.5), P(6, -59), P(7.5, -53)], material('#76767e'))
}

const tournament = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 150, ['#5e6e86', '#76849a', '#8e9aac', '#a8b0bc'])
  for (const [x, y, w] of [[80, 26, 110], [250, 40, 140], [370, 18, 80]]) cloud(c, x, y, w, shades('#6e7a8e', '#8a94a6', '#5a6476'))
  // A crow flapping over the ruin.
  c.dots([[200, 40], [201, 41], [202, 41], [203, 41], [204, 40], [202, 42]], '#2a2a34')
  ridge(c, hills(30, 132, 14, 30), 150, { base: '#6a8a72', lit: '#7e9c82' })
  // The far curtain wall with battlements, broken open in the middle.
  const breach = (x) => x > 150 && x < 232
  const wallTop = (x) => (breach(x) ? 142 - Math.round(Math.min(x - 150, 232 - x) * 0.5) : 84 + ((x >> 3) % 2) * 6)
  stoneBlocks(c, { x0: 0, y0: 70, x1: WIDTH - 1, y1: 150 }, (x, y) => y >= wallTop(x), { base: '#6e6c78', light: '#828090', shade: '#605e6a', mortar: '#4a4854' }, 7, 2)
  for (const [bx, by] of [[150, 146], [162, 140], [226, 142], [236, 146]]) boulder(c, bx, by, 6, 4, material('#6e6c78'))
  gradient(c, 0, 146, WIDTH - 1, HEIGHT - 1, ['#7a6c4e', '#6e6044', '#62553a', '#544a32'])
  tufts(c, 148, HEIGHT, ['#6a7a3e', '#56662e'], 140, 6)
  specks(c, { x0: 0, y0: 150, x1: WIDTH, y1: HEIGHT }, ['#8a7c5c', '#4a402a'], 700, 7)
  ruinedTower(c, 12, 80, 38, '#a8322e')
  ruinedTower(c, 300, 370, 52, '#3a5a9a')
  // The tilt: a low wooden barrier down the yard that jousters ride along.
  c.rect(60, 160, 330, 163, shades('#7a5634', '#9a7448', '#54391f'))
  for (let px = 64; px < 330; px += 22) c.rect(px, 163, px + 2, 174, material('#54391f'), plain)
  squire(c, 104, 158)
  squire(c, 290, 156)
  champion(c, 240, 202, 1.5)
  // Broken lance pieces and a dented helmet in the dirt.
  c.line([40, 204], [76, 196], 3, shades('#c8bca4', '#e0d6c0', '#9a8e78'))
  c.line([310, 210], [344, 204], 3, shades('#8a3a30', '#a84a3e', '#6a2a22'))
  c.ellipse(120, 204, 7, 6, material('#76767e'))
  c.rect(115, 203, 125, 204, material('#14121a'), flat)
}

// ---------------------------------------------------------------------------
// The troll child: a crying baby troll in a hunter's net, and something huge in the trees.
// ---------------------------------------------------------------------------

/** The big troll parent, a shadow among the trees with glowing eyes, pushing a tree over. */
const trollShadow = (c, x, y) => {
  const dark = shades('#2e4a3a', '#3a5a46', '#24402f', '#24402f')
  // The tree it's shoving aside, leaning over, with a couple of snapped branches.
  const bark = shades('#3a3026', '#4a3e30', '#2a221a')
  c.line([x - 96, y + 50], [x - 64, y - 96], 8, bark, plain)
  c.line([x - 76, y - 40], [x - 98, y - 60], 3, bark, plain)
  c.line([x - 70, y - 70], [x - 52, y - 92], 3, bark, plain)
  // A hunched giant: a huge back and shoulders, the head pushed forward, long arms.
  c.ellipse(x, y + 16, 44, 46, dark, plain)
  c.ellipse(x - 2, y - 26, 50, 26, dark, plain)
  c.ellipse(x - 16, y - 46, 18, 16, dark, plain)
  c.line([x - 40, y - 32], [x - 66, y - 64], 15, dark, plain)
  c.ellipse(x - 68, y - 68, 9, 8, dark, plain)
  c.line([x + 40, y - 24], [x + 54, y + 24], 15, dark, plain)
  c.ellipse(x + 56, y + 30, 9, 8, dark, plain)
  // Its brow ridge, a little lighter where the dim light catches it.
  c.line([x - 30, y - 54], [x - 4, y - 54], 3, shades('#3a5a46', '#3a5a46', '#3a5a46'), flat)
}
/** The giant's eyes, glowing through the mist (drawn after the mist so they stay bright). */
const trollEyes = (c, x, y) => {
  glow(c, x - 16, y - 47, 22, '#ffd84a', 0.35)
  c.eyes(x - 16, y - 51, 7, '#ffd84a')
}


/** The net hanging from a branch, with the baby troll bundled up inside it, crying. */
const nettedTroll = (c, x, y) => {
  const skin = shades('#8e9c7a', '#a8b692', '#6e7c5c', '#4a563e')
  const ropeColor = '#c8b07a'
  c.line([x, 34], [x, y - 40], 1.5, shades(ropeColor, ropeColor, '#8a7448'), flat)
  // Inside the net: the round little body, toes poking out at the bottom, one hand gripping the mesh.
  c.ellipse(x + 2, y + 10, 25, 21, skin)
  for (const [fx, fy] of [[x - 13, y + 31], [x + 15, y + 30]]) {
    c.ellipse(fx, fy, 7, 4, skin)
    c.dots([[fx - 4, fy + 2], [fx - 1, fy + 3], [fx + 2, fy + 2]], skin.edge)
  }
  c.ellipse(x + 26, y + 2, 5, 5, skin)
  c.dots([[x + 27, y - 1], [x + 28, y + 1], [x + 28, y + 3]], skin.edge)
  // The head: big floppy ears, a tuft of hair, a wide nose, a wailing mouth and huge teary eyes.
  for (const side of [-1, 1]) c.polygon([[x - 2 + side * 15, y - 20], [x - 2 + side * 34, y - 30], [x - 2 + side * 22, y - 8]], skin)
  c.ellipse(x - 2, y - 12, 19, 16, skin)
  for (const dx of [-4, -1, 2]) c.line([x - 2 + dx, y - 27], [x - 4 + dx * 1.6, y - 33], 1, material('#3a4430'), flat)
  c.ellipse(x - 2, y - 6, 5, 3.5, shades('#7e8c6a', '#98a684', '#5e6c4c'))
  for (const side of [-1, 1]) {
    const ex = x - 2 + side * 9
    c.ellipse(ex, y - 15, 5.5, 6, shades('#f4f4ec', '#ffffff', '#cfcfc4', '#4a563e'))
    c.ellipse(ex + side, y - 14, 2.6, 3.2, shades('#2a2a3a', '#2a2a3a', '#2a2a3a'), flat)
    c.dots([[ex - 1, y - 17], [ex, y - 17]], '#ffffff')
    c.line([ex - side * 5, y - 22], [ex + side * 4, y - 21], 1, material('#4a563e'), flat)
    for (let t = 0; t < 10; t++) c.set(ex + side * (3 + Math.floor(t / 4)), y - 9 + t, '#7ac8f0')
    c.dots([[ex + side * 5, y + 3], [ex + side * 5, y + 4]], '#a8e0ff')
  }
  c.ellipse(x - 2, y + 2, 7, 4.5, shades('#5a1e1e', '#7a2e2e', '#3a1212'), flat)
  c.ellipse(x - 2, y + 4, 3.5, 1.6, shades('#c85a5a', '#c85a5a', '#c85a5a'), flat)
  c.dots([[x - 7, y], [x + 3, y]], '#f2ecd8')
  // The net bag: narrow at the top knot, round at the bottom. Rope runs both ways inside it,
  // with a lighter knot where two cross, and a heavier rope round its edge.
  const inBag = (tx, ty) =>
    ty >= y - 40 && (ty < y - 8 ? Math.abs(tx - x) <= (ty - (y - 40)) * 0.95 : ((tx - x) / 32) ** 2 + ((ty - (y + 4)) / 31) ** 2 <= 1)
  for (let ty = y - 40; ty <= y + 36; ty++) {
    for (let tx = x - 34; tx <= x + 34; tx++) {
      if (!inBag(tx, ty)) continue
      const rim = !inBag(tx - 1, ty) || !inBag(tx + 1, ty) || !inBag(tx, ty + 1)
      const one = (tx - x + ty - y + 80) % 8 === 0
      const other = (tx - x - (ty - y) + 80) % 8 === 0
      if (rim) c.set(tx, ty, '#8a7448')
      else if (one || other) c.set(tx, ty, one && other ? '#f0dca8' : ropeColor)
    }
  }
  c.ellipse(x, y - 40, 3, 2.5, shades(ropeColor, '#f0dca8', '#8a7448'))
}

const trollChild = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 140, ['#8ab49a', '#a2c6aa', '#bcd6b8', '#cee0c2'])
  pineRow(c, 112, 50, 80, 18, shades('#7aa08a', '#8cb09a', '#6a907a'), 2)
  mist(c, 70, 120, '#c8dcc4', 0.5)
  pineRow(c, 134, 60, 100, 22, shades('#44705a', '#56826a', '#34604a'), 3)
  trollShadow(c, 304, 112)
  mist(c, 96, 144, '#a8c8b0', 0.5)
  trollEyes(c, 304, 112)
  gradient(c, 0, 134, WIDTH - 1, HEIGHT - 1, ['#4a6a3a', '#3e5e32', '#32502a', '#284422'])
  tufts(c, 136, HEIGHT, ['#5e8244', '#2a4420', '#6e9450'], 260, 4)
  // Something big has trampled through: broken saplings and a deep footprint.
  c.line([250, 160], [262, 150], 2, shades('#4a3e30', '#4a3e30', '#4a3e30'), flat)
  c.ellipse(276, 186, 16, 5, shades('#263c1e', '#263c1e', '#263c1e'), flat)
  for (const tx of [262, 270, 280, 288]) c.ellipse(tx, 180, 2.5, 2, shades('#263c1e', '#263c1e', '#263c1e'), flat)
  // The great oak in front: a thick trunk on the left with one branch reaching over the path.
  oak(c)
  nettedTroll(c, 186, 112)
  // Ferns along the front, each a fan of short slanted fronds.
  for (const fx of [90, 150, 230, 340]) for (let i = -3; i <= 3; i++) c.line([fx, 214], [fx + i * 7, 196 + Math.abs(i) * 3], 2, shades('#4a7a3a', '#5e9048', '#36602a'), plain)
}
/** Bark: dark grooves running up a trunk, lit along its left side. `inside` says which pixels are trunk. */
const bark = (c, box, inside, left, right, seed) => {
  for (let y = Math.floor(box.y0); y <= box.y1; y++) {
    for (let x = Math.floor(box.x0); x <= box.x1; x++) {
      if (!inside(x, y)) continue
      const across = (x - left(y)) / Math.max(1, right(y) - left(y))
      const groove = (x + Math.round(smoothNoise(y, seed + x % 7, 14) * 4)) % 6 === 0
      const tone = across < 0.25 ? '#64503a' : across < 0.7 ? '#4a3828' : '#32261a'
      c.set(x, y, groove ? '#22180e' : tone)
    }
  }
}

/** The oak in the troll child's forest: the trunk at the left edge, a long branch and a crown of leaves. */
const oak = (c) => {
  const left = () => 0
  const right = (y) => 38 + Math.max(0, y - 100) * 0.25
  bark(c, { x0: 0, y0: 0, x1: 70, y1: HEIGHT - 1 }, (x, y) => x <= right(y), left, right, 3)
  c.polygon([[30, 18], [214, 28], [216, 36], [36, 40]], shades('#4a3828', '#64503a', '#32261a', '#22180e'), plain)
  c.line([120, 24], [150, 8], 4, shades('#4a3828', '#64503a', '#32261a'), plain)
  // The crown: many clumps of leaves, each lit on top, with brighter leaf flecks scattered on.
  for (let i = 0; i < 16; i++) {
    const lx = noise(i, 1, 8) * 240 - 10
    const ly = noise(i, 2, 8) * 22 - 4
    const r = 16 + noise(i, 3, 8) * 16
    c.ellipse(lx, ly, r, r * 0.7, shades('#2e4e30', '#44683e', '#223a24'), plain)
  }
  specks(c, { x0: 0, y0: 0, x1: 240, y1: 40 }, ['#5a8048', '#4a7040'], 500, 9, (x, y) => c.pixels[y][x] === '#44683e' || c.pixels[y][x] === '#2e4e30')
}


// ---------------------------------------------------------------------------
// Troll at the toll bridge: a grey troll on a stone bridge at sunset, juggling boulders.
// ---------------------------------------------------------------------------

/** The sunset: warm bands down the sky, a low sun with its glow, and purple hills. */
const sunset = (c, bands, sunX, sunY) => {
  gradient(c, 0, 0, WIDTH - 1, 140, bands)
  glow(c, sunX, sunY, 60, '#ffe0a0', 0.35)
  c.ellipse(sunX, sunY, 14, 14, shades('#fff2c0', '#fffbe0', '#ffd890'), flat)
  for (const [x, y, w] of [[70, 40, 120], [250, 28, 90]]) for (let i = 0; i < 3; i++) c.line([x - w / 2 + i * 10, y + i * 5], [x + w / 2 - i * 14, y + i * 5], 2, shades('#c87070', '#c87070', '#c87070'), flat)
}

/** The stone bridge: a deck with a low wall, arches over the river, and blocks lit on the left. */
const stoneBridge = (c) => {
  const lit = { base: '#8a8094', light: '#a69cb0', shade: '#7a7084', mortar: '#5a5266' }
  const archHoles = [[90, 34], [192, 38], [294, 34]]
  const underArch = (x, y) => archHoles.some(([ax, r]) => ((x - ax) / r) ** 2 + ((y - 198) / (r * 1.1)) ** 2 < 1)
  // Through each arch: the far bank in shadow, and the river running on under it.
  for (let y = 150; y < 190; y++) for (let x = 0; x < WIDTH; x++) if (underArch(x, y)) c.set(x, y, y < 180 - smoothNoise(x, 4, 9) * 6 ? '#3a2e46' : '#4a3e5e')
  stoneBlocks(c, { x0: 0, y0: 140, x1: WIDTH - 1, y1: 190 }, (x, y) => !underArch(x, y), lit, 8, 3)
  // The inside of each arch's curve, in shadow.
  for (const [ax, r] of archHoles) for (let y = 156; y < 191; y++) for (let x = ax - r - 3; x <= ax + r + 3; x++) if (!underArch(x, y) && underArch(x, y + 3)) c.set(x, y, '#5a5266')
  fill(c, 0, 134, WIDTH - 1, 140, '#9a90a4')
  fill(c, 0, 134, WIDTH - 1, 134, '#bab0c4')
  fill(c, 0, 141, WIDTH - 1, 142, '#5a5266')
  // The piers stand in the water: a dark line where stone meets river.
  fill(c, 0, 190, WIDTH - 1, 190, '#3a3446')
}

/** The river under the bridge: dark water with the sunset's light rippling on it. */
const river = (c) => {
  gradient(c, 0, 150, WIDTH - 1, HEIGHT - 1, ['#5a4a6a', '#4a4062', '#3e3a5a', '#2c2c48'])
  for (let i = 0; i < 80; i++) {
    const y = 192 + Math.floor(noise(i, 1, 9) * 24)
    const x = Math.floor(noise(i, 2, 9) * WIDTH)
    c.line([x, y], [x + 4 + noise(i, 3, 9) * 10, y], 1, shades('#f0a070', '#f0a070', '#f0a070'), flat)
  }
}

/** The toll troll: huge, grey, sitting on the bridge's wall, both arms up to juggle. */
const tollTroll = (c, x, y) => {
  const skin = shades('#868a96', '#a2a6b2', '#686c78', '#44465a')
  const pale = shades('#9a9eaa', '#b4b8c2', '#868a96', '#44465a')
  const crease = (from, to) => c.line(from, to, 1, material('#5a5e6a'), flat)
  // Short shins and big flat feet dangling against the front of the bridge.
  for (const side of [-1, 1]) {
    c.line([x + side * 18, y + 2], [x + side * 21, y + 22], 13, skin)
    c.ellipse(x + side * 23, y + 27, 11, 6, skin)
    for (let t = 0; t < 3; t++) c.set(x + side * (28 - t * 3), y + 31, '#44465a')
  }
  // Thighs seen end-on as he sits, and the belly sagging over a loincloth.
  for (const side of [-1, 1]) c.ellipse(x + side * 17, y - 4, 15, 10, skin)
  c.ellipse(x, y - 56, 42, 17, skin)
  c.ellipse(x, y - 32, 34, 30, skin)
  c.ellipse(x - 5, y - 26, 22, 17, pale, plain)
  crease([x - 20, y - 46], [x - 6, y - 44])
  crease([x + 6, y - 44], [x + 20, y - 46])
  c.dots([[x - 3, y - 22], [x - 2, y - 21]], '#5a5e6a')
  c.polygon([[x - 27, y - 12], [x + 27, y - 12], [x + 23, y + 6], [x + 7, y + 2], [x, y + 11], [x - 7, y + 2], [x - 23, y + 6]], shades('#6a4a30', '#84603e', '#4c3420', '#32220f'))
  c.line([x - 27, y - 12], [x + 27, y - 12], 2, material('#3e2a18'), flat)
  // Arms out and up: elbows wide, thick forearms, big open hands tossing the boulders.
  for (const side of [-1, 1]) {
    c.line([x + side * 34, y - 56], [x + side * 56, y - 74], 14, skin)
    c.ellipse(x + side * 56, y - 74, 8, 8, skin)
    c.line([x + side * 56, y - 74], [x + side * 47, y - 98], 16, skin)
    crease([x + side * 52, y - 86], [x + side * 47, y - 92])
    c.ellipse(x + side * 46, y - 103, 9, 7, skin)
    for (const f of [-5, 0, 5]) c.line([x + side * 46 + f, y - 106], [x + side * 46 + f * 1.3, y - 112], 3, skin)
  }
  // The head sunk between the shoulders: ears out, a heavy brow, little eyes, a long nose and tusks.
  for (const side of [-1, 1]) c.polygon([[x + side * 12, y - 76], [x + side * 28, y - 84], [x + side * 16, y - 68]], skin)
  c.ellipse(x, y - 72, 17, 15, skin)
  c.ellipse(x, y - 79, 15, 4.5, pale)
  c.dots([[x - 7, y - 74], [x - 6, y - 74], [x + 6, y - 74], [x + 7, y - 74]], '#f0c030')
  c.dots([[x - 7, y - 73], [x + 7, y - 73]], '#2a2a30')
  c.ellipse(x, y - 67, 5, 7, shades('#7a7e8a', '#9296a2', '#5a5e6a'))
  c.polygon([[x - 11, y - 61], [x + 11, y - 61], [x + 9, y - 56], [x - 9, y - 56]], shades('#767a86', '#8a8e9a', '#5a5e6a'))
  c.line([x - 10, y - 61], [x + 10, y - 61], 1, material('#2a2026'), flat)
  for (const side of [-1, 1]) c.polygon([[x + side * 6, y - 61], [x + side * 8, y - 67], [x + side * 9.5, y - 61]], BONE)
  for (const hx of [-4, 0, 4]) c.line([x + hx, y - 86], [x + hx * 1.8, y - 92], 1, material('#3a3a44'), flat)
  specks(c, { x0: x - 34, y0: y - 64, x1: x + 34, y1: y }, ['#5a5e6a', '#a8acb6'], 70, 77, (px, py) => c.pixels[py][px] === skin.base)
}

const trollToll = (c) => {
  sunset(c, ['#2e2e5a', '#5a3e6e', '#a85a6a', '#e08868', '#f6b880'], 304, 122)
  ridge(c, hills(40, 124, 26, 60), 150, { base: '#6a4a6a', lit: '#84607e' })
  ridge(c, hills(41, 138, 14, 40), 150, { base: '#4e3a52', lit: '#604a62' })
  river(c)
  stoneBridge(c)
  // Reeds at both banks, in front of the bridge.
  for (const rx of [6, 24, 350, 368]) for (let i = 0; i < 4; i++) c.line([rx + i * 3, 216], [rx + i * 4 - 4, 192 - i * 3], 1.5, shades('#3a4a2a', '#4a5a34', '#2a3a1e'), plain)
  tollTroll(c, 192, 140)
  // Three boulders in the air, with dashes showing the loop they're thrown in.
  const rock = shades('#7a7480', '#9a94a0', '#5a5462', '#3a3442')
  for (const [bx, by, r] of [[146, 28, 9], [192, 12, 10], [234, 22, 9]]) boulder(c, bx, by, r, r * 0.9, rock)
  for (const [x, y] of [[156, 14], [164, 9], [172, 6], [210, 6], [218, 9], [226, 12]]) c.dots([[x, y], [x + 1, y]], '#fff0d0')
}

// ---------------------------------------------------------------------------
// Archers' watchtower: a crumbling tower with skeleton archers on top, arrows flying at the path.
// ---------------------------------------------------------------------------

/** The tower: round stone, lit on the left and dark on the right, with battlements, cracks and slits. */
const tower = (c, x0, x1, top, bottom, onTop) => {
  const mid = (x0 + x1) / 2
  const half = (x1 - x0) / 2
  stoneBlocks(c, { x0, y0: top, x1, y1: bottom }, () => true, { base: '#867c8e', light: '#a49aac', shade: '#746a7c', mortar: '#564e60' }, 8, 51)
  // Shade it like a round tower: brighter toward the left, darker toward the right.
  for (let y = top; y <= bottom; y++) {
    for (let x = x0; x <= x1; x++) {
      const across = (x - mid) / half
      if (across < -0.55) tintPixel(c, x, y, '#ffffff', 0.15)
      else if (across > 0.65) tintPixel(c, x, y, '#1a1424', 0.4)
      else if (across > 0.2) tintPixel(c, x, y, '#1a1424', 0.22)
    }
  }
  // Arrow slits, a hole where stones have fallen out, cracks and ivy.
  for (const sy of [top + 30, top + 70]) c.rect(mid - 4, sy, mid - 2, sy + 14, material('#1a1620'), flat)
  c.polygon([[x1 - 14, top + 50], [x1 - 2, top + 44], [x1, top + 66], [x1 - 8, top + 62]], material('#2e2836'), flat)
  for (const [x, y] of [[x0 + 8, top + 40], [x0 + 16, top + 90], [mid + 10, top + 104]]) {
    c.line([x, y], [x + 3, y + 8], 1, material('#3a3442'), flat)
    c.line([x + 3, y + 8], [x + 1, y + 14], 1, material('#3a3442'), flat)
  }
  specks(c, { x0, y0: top + 60, x1, y1: bottom }, ['#4a6a34', '#5e8240', '#3a5428'], 400, 5, (x, y) => noise(x >> 2, y >> 2, 3) > 0.45 && x < mid + (y - top - 60) * 0.5)
  // Whatever stands on top (the archers) goes behind the battlements' front.
  onTop()
  c.rect(x0 - 6, top - 6, x1 + 6, top, shades('#8a8094', '#a69cb0', '#6a6274'))
  for (let x = x0 - 6, i = 0; x < x1; x += 24, i++) c.rect(x, top - 18 + (i === 3 ? 7 : 0), x + 9, top - 6, shades('#8a8094', '#a69cb0', '#6a6274'))
  for (const [bx, r] of [[x0 - 10, 6], [x1 + 8, 5], [x1 + 18, 4]]) boulder(c, bx, bottom + 2, r, r * 0.7, material('#7a7084'))
}

/** An arrow in flight or stuck in the ground: a shaft with a pale fletching. */
const arrow = (c, [x0, y0], [x1, y1]) => {
  c.line([x0, y0], [x1, y1], 1, shades('#c8b080', '#c8b080', '#c8b080'), flat)
  const tail = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([dx, dy]) => [Math.round(x0) + dx, Math.round(y0) + dy])
  c.dots(tail, '#e8e0e8')
  c.dots([[Math.round(x1), Math.round(y1)], [Math.round(x1) - 1, Math.round(y1)]], '#9aa0aa')
}

const watchtower = (c) => {
  sunset(c, ['#3e3466', '#6e4a74', '#b46a6a', '#e09a6a'], 90, 120)
  ridge(c, hills(50, 122, 28, 70), 150, { base: '#5e4466', lit: '#76587a' })
  ridge(c, hills(51, 138, 14, 40), 150, { base: '#4a3a46', lit: '#5c4a56' })
  gradient(c, 0, 142, WIDTH - 1, HEIGHT - 1, ['#6a543a', '#5e4a32', '#52402a', '#463622'])
  const path = [[150, 142], [176, 142], [130, 216], [40, 216]]
  c.polygon(path, shades('#8a7050', '#a08460', '#6e583c'), plain)
  const onPath = (x, y) => c.pixels[y]?.[x] === '#8a7050' || c.pixels[y]?.[x] === '#a08460' || c.pixels[y]?.[x] === '#6e583c'
  specks(c, { x0: 40, y0: 142, x1: 176, y1: HEIGHT }, ['#a08460', '#5e4a32'], 500, 13, onPath)
  tufts(c, 144, HEIGHT, ['#b8a058', '#8a7838', '#c8b068'], 340, 12, onPath)
  // A dead tree on the left, its bare branches against the sky.
  const wood = shades('#3a2a22', '#4e3a2e', '#2a1e18')
  c.line([30, 172], [36, 96], 6, wood, plain)
  for (const [sx, sy, ex, ey] of [[34, 108, 10, 92], [35, 104, 62, 82], [33, 126, 16, 116], [34, 118, 54, 106], [20, 112, 12, 100], [52, 88, 58, 76]]) c.line([sx, sy], [ex, ey], 2, wood, plain)
  tower(c, 250, 334, 66, 184, () => {
    for (const ax of [262, 292, 322]) archerSkeleton(c, ax, 86, 0.8, -1)
  })
  // Arrows on their way down to the path, and two already stuck in the ground.
  arrow(c, [240, 78], [224, 86])
  arrow(c, [196, 106], [182, 118])
  arrow(c, [152, 146], [144, 160])
  for (const [x, y] of [[112, 194], [160, 180], [94, 206]]) arrow(c, [x - 4, y - 10], [x, y])
}

// ---------------------------------------------------------------------------
// The wishing well: an old stone well in an empty village square at dusk.
// ---------------------------------------------------------------------------

/** A cottage: a plastered wall between beams, a thatched or tiled roof, shuttered windows, a door. */
const cottage = (c, x0, x1, top, ground, roofColor) => {
  const wall = shades('#b49a7a', '#ccb28e', '#94805e')
  c.rect(x0, top, x1, ground, wall, plain)
  for (const bx of [x0, x1 - 2, (x0 + x1) / 2]) c.rect(bx, top, bx + 2, ground, material('#3e2a1a'), flat)
  c.rect(x0, top + (ground - top) / 2, x1, top + (ground - top) / 2 + 1, material('#3e2a1a'), flat)
  const mid = (x0 + x1) / 2
  c.polygon([[x0 - 8, top + 2], [mid, top - 34], [x1 + 8, top + 2]], shades(roofColor, tint(roofColor, 0.25), tint(roofColor, -0.3)), plain)
  for (let y = top - 28; y < top; y += 5) c.line([mid - (y - top + 34) * 0.9, y], [mid + (y - top + 34) * 0.9, y], 1, material(tint(roofColor, -0.4)), flat)
  // Windows dark (nobody's home), with open shutters either side.
  for (const wx of [x0 + 8, x1 - 22]) {
    c.rect(wx, top + 8, wx + 13, top + 20, material('#1e1a24'), flat)
    c.rect(wx + 6, top + 8, wx + 7, top + 20, material('#3e2a1a'), flat)
    for (const sx of [wx - 5, wx + 14]) c.rect(sx, top + 7, sx + 4, top + 21, shades('#4a6a5a', '#5c7e6c', '#3a5448'), plain)
  }
  c.rect(mid - 6, ground - 22, mid + 6, ground, shades('#5a3a20', '#74502e', '#3e2614'))
  c.set(mid + 4, ground - 11, '#e2b848')
}

/** The square's cobbles: rows of rounded stones, smaller and closer together toward the back. */
const cobbles = (c, y0) => {
  gradient(c, 0, y0, WIDTH - 1, HEIGHT - 1, ['#7a7066', '#6e645a', '#625a50'])
  for (let y = y0 + 2, row = 0; y < HEIGHT; row++) {
    const size = 2 + (y - y0) * 0.06
    for (let x = (row % 2) * size; x < WIDTH; x += size * 2.2) {
      const tone = noise(Math.floor(x), row, 3) > 0.5 ? '#8a8076' : '#80766c'
      c.ellipse(x, y, size, size * 0.55, shades(tone, '#a0968a', '#5a524a', '#4a443c'))
    }
    y += size * 1.2
  }
}

/** The well: a round stone wall, a little shingle roof on two posts, a crank, a rope and a bucket. */
const well = (c, x, y) => {
  const wood = shades('#6a4a2e', '#866244', '#4c3420', '#32220f')
  // Stone ring: the back rim, the dark water inside, then the front wall of blocks.
  c.ellipse(x, y - 30, 34, 10, shades('#9a9286', '#b4ac9e', '#7a7266'))
  c.ellipse(x, y - 30, 28, 7, shades('#0e1a24', '#1a2a38', '#0e1a24'), flat)
  c.dots([[x - 8, y - 31], [x - 7, y - 31], [x + 4, y - 29]], '#8ab0c8')
  const curve = (px) => Math.sqrt(Math.max(0, 1 - ((px - x) / 34) ** 2))
  const inWall = (px, py) => Math.abs(px - x) <= 34 && py >= y - 31 + curve(px) * 10 && py <= y + curve(px) * 6
  stoneBlocks(c, { x0: x - 34, y0: y - 30, x1: x + 34, y1: y + 6 }, inWall, { base: '#8a8276', light: '#a49c8e', shade: '#6e665a', mortar: '#4e483e' }, 7, 8)
  // Shade the wall round: lighter toward the left, darker toward the right.
  for (let py = y - 26; py <= y + 6; py++) {
    for (let px = x - 34; px <= x + 34; px++) {
      const across = (px - x) / 34
      if (!inWall(px, py)) continue
      if (across < -0.6) tintPixel(c, px, py, '#ffffff', 0.12)
      else if (across > 0.6) tintPixel(c, px, py, '#2a2230', 0.35)
      else if (across > 0.15) tintPixel(c, px, py, '#2a2230', 0.18)
    }
  }
  // Posts, crossbar and crank.
  for (const side of [-1, 1]) c.rect(x + side * 30 - 2, y - 84, x + side * 30 + 2, y - 26, wood)
  c.rect(x - 32, y - 76, x + 32, y - 73, wood)
  c.line([x + 32, y - 75], [x + 40, y - 70], 2, material('#5a5e6a'), flat)
  c.line([x + 40, y - 70], [x + 40, y - 64], 2, material('#5a5e6a'), flat)
  // The roof: two slopes of wooden shingles.
  c.polygon([[x - 44, y - 80], [x, y - 108], [x + 44, y - 80]], shades('#7a3a28', '#9a4a34', '#58281c'), plain)
  for (let r = 0; r < 4; r++) c.line([x - 40 + r * 9, y - 82 - r * 6], [x + 40 - r * 9, y - 82 - r * 6], 1, material('#3a1a10'), flat)
  // The rope and bucket hanging just above the water.
  c.line([x, y - 74], [x, y - 52], 1, shades('#c8b07a', '#c8b07a', '#c8b07a'), flat)
  c.polygon([[x - 6, y - 52], [x + 6, y - 52], [x + 5, y - 42], [x - 5, y - 42]], wood)
  c.rect(x - 6, y - 49, x + 6, y - 48, material('#5a5e6a'), flat)
}

/** The wooden sign beside the well, its words shown as rows of little dark marks. */
const wellSign = (c, x, y) => {
  c.rect(x - 1, y - 46, x + 1, y, material('#4c3420'))
  c.rect(x - 18, y - 52, x + 18, y - 34, shades('#8a6a44', '#a4845a', '#6a4e30', '#3e2c1a'))
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) if (noise(i, row, 70) > 0.25) fill(c, x - 14 + i * 5, y - 49 + row * 5, x - 11 + i * 5, y - 49 + row * 5, '#3e2c1a')
}

const wishingWell = (c) => {
  sunset(c, ['#3e4a7e', '#7a6a8e', '#c48a7a', '#f0b482', '#f8d2a0'], 192, 114)
  c.polygon([[182, 120], [187, 72], [192, 120]], material('#5a4a62'), flat)
  ridge(c, hills(60, 118, 10, 40), 140, { base: '#7a6474', lit: '#8e7686' })
  cottage(c, 6, 92, 96, 140, '#6a4a3a')
  cottage(c, 292, 378, 92, 140, '#7a3a2a')
  cottage(c, 126, 166, 104, 132, '#5a4a52')
  cobbles(c, 134)
  // Long evening shadows cast toward us and to the right, away from the low sun.
  for (let y = 186; y < 212; y++) for (let x = 200; x < 300; x++) if (((x - 248) / 54) ** 2 + ((y - 200) / 10) ** 2 < 1) tintPixel(c, x, y, '#2a2230', 0.4)
  for (let y = 194; y < 200; y++) tintPixel(c, 282 + (y - 194) * 3, y, '#2a2230', 0.4)
  well(c, 196, 196)
  wellSign(c, 272, 196)
  // A few coins glinting at the well's foot, leaves blowing across the empty square, a crow on a roof.
  c.dots([[166, 200], [167, 200], [226, 202], [227, 202]], '#f0c848')
  for (const [x, y] of [[60, 170], [110, 190], [330, 176], [150, 160], [356, 204]]) c.dots([[x, y], [x + 1, y], [x + 1, y - 1]], noise(x, y, 1) > 0.5 ? '#c8742a' : '#a85a20')
  c.ellipse(336, 58, 5, 3.5, material('#1e1a24'))
  c.ellipse(341, 55, 2.5, 2.5, material('#1e1a24'))
  c.dots([[344, 55], [345, 55]], '#e2b848')
}

// ---------------------------------------------------------------------------
// Hungry wolves: a pack of thin grey wolves across a misty forest path.
// ---------------------------------------------------------------------------

/** A tall pine trunk at the edge of the picture: dark bark with ridges, lit down its left side. */
const trunk = (c, x, w) => {
  bark(c, { x0: x - w, y0: 0, x1: x + w, y1: HEIGHT - 1 }, () => true, () => x - w, () => x + w, x)
}

const wolves = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 140, ['#9cbaa8', '#b2ccb8', '#c8dcc6', '#d6e4d2'])
  pineRow(c, 110, 44, 70, 14, shades('#8cac9c', '#9cbaa8', '#7c9c8c'), 6)
  mist(c, 70, 118, '#dce8d8', 0.55)
  pineRow(c, 126, 60, 96, 20, shades('#5a806a', '#6a927a', '#4a705a'), 7)
  mist(c, 100, 136, '#c4d8c4', 0.45)
  pineRow(c, 140, 80, 120, 34, shades('#34564a', '#44685a', '#264438'), 8)
  gradient(c, 0, 134, WIDTH - 1, HEIGHT - 1, ['#4e6a40', '#425e36', '#36502c', '#2c4424'])
  const onRoad = road(c, 196, 134, 10, 190, 90, shades('#7a6448', '#94805e', '#5e4c34', '#44361f'), 9)
  tufts(c, 136, HEIGHT, ['#6a8c4c', '#2e4826', '#7a9e58'], 300, 10, onRoad)
  sunbeams(c)
  trunk(c, 10, 12)
  trunk(c, 372, 14)
  // The pack: one far back, two flanking the path, and the alpha in front with its teeth bared.
  wolf(c, 240, 152, 0.65, -1, { coat: '#7a8088', head: 2 })
  wolf(c, 100, 180, 1.05, 1, { coat: '#8a8e96', head: 3 })
  wolf(c, 304, 184, 1.1, -1, { coat: '#7e848c', head: 4 })
  wolf(c, 212, 206, 1.45, -1, { coat: '#9a9ea6', snarl: true, head: 5 })
  for (const fx of [40, 350]) for (let i = -3; i <= 3; i++) c.line([fx, 216], [fx + i * 8, 194 + Math.abs(i) * 3], 2, shades('#3e6a32', '#52803e', '#2e5226'), plain)
}
/** Shafts of morning light slanting down from the top left through the trees. */
const sunbeams = (c) => {
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const across = x - y * 0.6
      if (smoothNoise(across + 400, 23, 16) > 0.68) tintPixel(c, x, y, '#f4f0c8', bayer(x, y) < 0.5 ? 0.16 : 0.1)
    }
  }
}


/**
 * Wraps a scene so every pixel it sets is rounded to whole pixels first (the figures are placed
 * with fractions, like 2.8 pixels from a skull's middle, and a canvas only has whole pixels).
 */
const wholePixels = (draw) => (c) => {
  const set = c.set.bind(c)
  c.set = (x, y, color) => set(Math.round(x), Math.round(y), color)
  draw(c)
}

const SCENE_LIST = {
  spear_wall: spearWall,
  storm,
  stranger: strangerScene,
  tavern,
  tournament,
  troll_child: trollChild,
  troll_toll: trollToll,
  watchtower,
  wishing_well: wishingWell,
  wolves,
}

/** Every scene in this group: the image name (as in events.json) and the function that draws it. */
export const SCENES = Object.fromEntries(Object.entries(SCENE_LIST).map(([image, draw]) => [image, wholePixels(draw)]))

/** Helpers shared with group 5's scenes (scripts/event-art/group-5.mjs), so the new pictures match this group's look. */
export {
  flat, plain, shades, tintPixel, noise, smoothNoise, hills, bayer, fill, gradient, ridge, glow, mist, stars, cloud,
  tufts, specks, rain, pineRow, leafyTree, boulder, rockFace, road, placer, BONE, SOCKET, skull, lightning, peak, bark,
  wholePixels,
}
