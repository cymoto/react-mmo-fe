/**
 * Quest event pictures, group 5: wild_honey, swollen_ford, mapmaker, roadside_dice, fever_camp,
 * bone_fishers, procession, shipwreck, web_hollow and lightning_ridge. Each is 384 x 216 pixel art
 * with light from the top left, painted back to front like a stage (sky, far hills, ground, props,
 * figures, then weather and light on top).
 *
 * This group borrows its helpers from the earlier groups so the pictures match them: the skies,
 * ridges, glows, grass, trees, rocks and skeleton parts come from group 4, and the standing
 * people from group 3. The helpers below this comment are this group's own (bees, water, tents,
 * hooded mourners, webs, crystals, a drake and so on).
 */
import { material, tint } from '../pixel-canvas.mjs'
import { person } from './group-3.mjs'
import {
  BONE, SOCKET, bark, bayer, boulder, cloud, fill, flat, glow, gradient, hills, leafyTree, lightning, mist, noise, peak,
  pineRow, placer, plain, rain, ridge, road, rockFace, shades, skull, smoothNoise, specks, stars, tintPixel, tufts,
  wholePixels,
} from './group-4.mjs'
import { HEIGHT, WIDTH } from './pieces.mjs'

/** A material that is one colour all over (no light side or shade), for thin lines and flat shapes. */
const solid = (color) => shades(color, color, color)

/** Flowers dotted over the grass: a 2 x 2 dot of colour each, skipping pixels where `avoid` says no. */
const flowers = (c, box, colors, count, seed, avoid = () => false) => {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(box.x0 + noise(i, 30, seed) * (box.x1 - box.x0))
    const y = Math.floor(box.y0 + noise(i, 31, seed) * (box.y1 - box.y0))
    if (!avoid(x, y)) c.dots([[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]], colors[i % colors.length])
  }
}

/** Dims everything toward a colour near the edges of the picture (a vignette), so the middle stands out. */
const vignette = (c, color, strength) => {
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const dx = (x - WIDTH / 2) / (WIDTH / 2)
      const dy = (y - HEIGHT / 2) / (HEIGHT / 2)
      const far = Math.max(0, Math.hypot(dx, dy) - 0.7) / 0.7
      const level = Math.floor(far * strength * 6 + bayer(x, y)) / 6
      if (level > 0) tintPixel(c, x, y, color, Math.min(0.85, level))
    }
  }
}

// ---------------------------------------------------------------------------
// Wild honey: a buzzing hollow oak beside a sunny forest trail.
// ---------------------------------------------------------------------------

/** One bee: a yellow body with a black stripe and a pale wing above it. */
const bee = (c, x, y) => {
  c.dots([[x, y], [x + 2, y], [x, y + 1], [x + 2, y + 1]], '#f2c230')
  c.dots([[x + 1, y], [x + 1, y + 1], [x + 3, y]], '#1a1410')
  c.dots([[x, y - 1], [x + 1, y - 2], [x + 2, y - 1]], '#e8f0f8')
}

/** A swarm: bees scattered thickly near the middle of an oval and thinly toward its edge. */
const swarm = (c, cx, cy, rx, ry, count, seed) => {
  for (let i = 0; i < count; i++) {
    const angle = noise(i, 40, seed) * Math.PI * 2
    const reach = noise(i, 41, seed) ** 0.8
    bee(c, Math.round(cx + Math.cos(angle) * rx * reach), Math.round(cy + Math.sin(angle) * ry * reach))
  }
}

/**
 * The old oak: a wide trunk with flaring roots, bark grooves, a dark hollow full of golden
 * honeycomb with honey running down the bark, and a crown of leaves over the top of the picture.
 */
const hollowOak = (c, x, ground) => {
  const half = (y) => 24 + Math.max(0, y - (ground - 40)) ** 1.6 * 0.09
  const left = (y) => x - half(y)
  const right = (y) => x + half(y) * 0.9
  bark(c, { x0: x - 80, y0: 20, x1: x + 80, y1: ground }, (px, py) => px >= left(py) && px <= right(py), left, right, 5)
  // A few thick roots reaching out over the grass.
  const wood = shades('#4a3828', '#64503a', '#32261a', '#22180e')
  for (const [ex, ey] of [[x - 64, ground + 4], [x - 36, ground + 8], [x + 44, ground + 6], [x + 70, ground + 2]]) c.line([x + (ex - x) * 0.3, ground - 6], [ex, ey], 7, wood, plain)
  // The hollow: a dark split in the trunk, lit honeycomb inside, dark at the back.
  const hx = x - 4
  const hy = ground - 80
  c.ellipse(hx + 2, hy, 16, 25, shades('#1a120a', '#1a120a', '#1a120a'), flat)
  for (let row = -4; row <= 4; row++) {
    for (let col = -2; col <= 0; col++) {
      const cx = hx + col * 5 + (row % 2 ? 2 : 0) - 1
      const cy = hy + row * 4
      if (((cx - hx) / 11) ** 2 + ((cy - hy) / 19) ** 2 > 1) continue
      c.ellipse(cx, cy, 2.4, 2, shades('#e8a82a', '#ffd870', '#b87818'), plain)
      c.set(cx, cy, '#a86a10')
    }
  }
  c.line([hx + 10, hy - 20], [hx + 12, hy + 16], 2, solid('#0e0a06'), flat)
  // The lip of the hollow, worn smooth and a little lighter.
  c.line([hx - 14, hy - 10], [hx - 12, hy + 16], 2, solid('#7a6248'), flat)
  // Honey oozing over the lip and running down the bark in drips.
  for (const [dx, length] of [[-6, 18], [-1, 26], [4, 12]]) {
    c.line([hx + dx, hy + 18], [hx + dx, hy + 18 + length], 2, shades('#e8a82a', '#ffd870', '#b87818'), plain)
    c.ellipse(hx + dx, hy + 19 + length, 1.6, 2, shades('#f0b83a', '#ffe08a', '#c8881e'), plain)
  }
  glow(c, hx, hy, 30, '#ffd870', 0.2)
  // The branches, then the crown across the top of the picture, with lit leaf clumps and flecks.
  c.line([x - 20, 44], [x - 80, 20], 7, wood, plain)
  c.line([x + 16, 40], [x + 70, 18], 7, wood, plain)
  const leaves = shades('#3a6a32', '#52863e', '#2a4e26')
  for (let i = 0; i < 18; i++) {
    const lx = x - 150 + noise(i, 1, 21) * 300
    const ly = noise(i, 2, 21) * 30 - 6
    const r = 18 + noise(i, 3, 21) * 16
    c.ellipse(lx, ly, r, r * 0.7, leaves, plain)
  }
  specks(c, { x0: x - 170, y0: 0, x1: x + 170, y1: 46 }, ['#6ea04a', '#4a7a36'], 700, 22, (px, py) => [leaves.base, leaves.light].includes(c.pixels[py]?.[px]))
}

const wildHoney = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 136, ['#6aa4d8', '#8cbce4', '#b0d4ec', '#d4e8ea'])
  cloud(c, 70, 40, 80, shades('#f4f8fc', '#ffffff', '#cfdcea'))
  ridge(c, hills(71, 118, 20, 60), 140, { base: '#8aaab4', lit: '#a0bcc2', rim: '#b8ccd0' })
  for (let i = 0; i < 14; i++) leafyTree(c, i * 30 + noise(i, 3, 72) * 14, 128, 14 + noise(i, 4, 72) * 12, shades('#6a9474', '#7aa482', '#5a8464'), material('#5a5040'))
  for (let i = 0; i < 9; i++) leafyTree(c, 8 + i * 44 + noise(i, 1, 72) * 20, 136 + noise(i, 5, 72) * 4, 18 + noise(i, 2, 72) * 18, shades('#4a7a44', '#5e9050', '#36603a'), material('#4a3624'))
  gradient(c, 0, 130, WIDTH - 1, HEIGHT - 1, ['#74a850', '#649a44', '#548a3a', '#467a30'])
  const onRoad = road(c, 120, 130, 10, 96, 76, shades('#a08458', '#b89c70', '#806640', '#5e4a2e'), 73)
  tufts(c, 132, HEIGHT, ['#86b85a', '#3e6a2a', '#98c866'], 320, 74, onRoad)
  flowers(c, { x0: 0, y0: 140, x1: WIDTH, y1: HEIGHT }, ['#f2f2f2', '#e8d84a', '#d86aa8'], 50, 75, onRoad)
  hollowOak(c, 282, 196)
  // Bees pouring out of the hollow and a few more drifting over the trail.
  swarm(c, 262, 108, 58, 40, 60, 76)
  swarm(c, 196, 90, 60, 30, 12, 77)
  // Foxgloves growing at the oak's foot and beside the trail.
  for (const [fx, fy] of [[330, 204], [346, 200], [226, 206]]) {
    c.line([fx, fy], [fx, fy - 18], 1.5, solid('#3e6a2a'), flat)
    for (let b = 0; b < 5; b++) c.ellipse(fx + (b % 2 ? 2 : -2), fy - 17 + b * 3, 1.6, 1.3, shades('#c05aa0', '#e07ac0', '#8a3a72'), plain)
  }
}

// ---------------------------------------------------------------------------
// The swollen ford: a river running high and fast over its ford under a grey sky.
// ---------------------------------------------------------------------------

/** Fast brown water between two heights: dark bands, streaks of foam pulled along with the current. */
const torrent = (c, y0, y1, seed) => {
  gradient(c, 0, y0, WIDTH - 1, y1, ['#8a7c60', '#786c54', '#665e4c', '#565046'])
  for (let i = 0; i < 150; i++) {
    const y = y0 + 2 + Math.floor(noise(i, 50, seed) * (y1 - y0 - 3))
    const x = Math.floor(noise(i, 51, seed) * (WIDTH + 40)) - 20
    const near = (y - y0) / (y1 - y0)
    const length = 6 + noise(i, 52, seed) * 18 * (0.5 + near)
    const bend = Math.round(smoothNoise(x, seed + y, 30) * 2)
    const color = noise(i, 53, seed) > 0.55 ? '#e4e0d0' : noise(i, 53, seed) > 0.2 ? '#9a9480' : '#5e584a'
    c.line([x, y], [x + length, y + bend], 1, solid(color), flat)
  }
  // Standing waves: humps of water with a white crest on top and a dark trough behind, bigger up close.
  for (let i = 0; i < 24; i++) {
    const y = y0 + 4 + Math.floor(noise(i, 54, seed) * (y1 - y0 - 6))
    const x = Math.floor(noise(i, 55, seed) * WIDTH)
    const size = 2 + Math.round(((y - y0) / (y1 - y0)) * 4)
    c.ellipse(x, y, size * 1.6, size * 0.6, shades('#7e7258', '#8e8266', '#665c4a'), plain)
    c.line([x - size * 1.2, y - size * 0.5], [x + size * 0.6, y - size * 0.6], 1, solid('#f2f0e6'), flat)
  }
}

/** A stone of the old ford, just breaking the water, with white water piled up against it and a wake behind. */
const washedStone = (c, x, y, r) => {
  c.ellipse(x, y, r, r * 0.45, shades('#6e6a66', '#8a8682', '#52504c', '#3a3836'))
  // The water heaps up on the upstream (left) side and tears away downstream.
  c.ellipse(x - r * 0.9, y - 1, r * 0.6, r * 0.35, shades('#e8e8e0', '#ffffff', '#c8c8bc'), plain)
  for (let i = 0; i < 4; i++) c.line([x + r * 0.5, y - 1 + i], [x + r * 2.2 + i * 4, y + i * 1.5], 1, solid(i % 2 ? '#c8c8bc' : '#e8e8e0'), flat)
  c.dots([[x - r - 2, y - 3], [x - r, y - 4], [x - r + 2, y - 4]], '#ffffff')
}

/** The ford's marker post, water swirling round its foot and old flood lines on the wood. */
const fordPost = (c, x, water, height) => {
  c.rect(x - 3, water - height, x + 3, water, shades('#6a4a2e', '#866244', '#4c3420', '#32220f'))
  c.polygon([[x - 4, water - height], [x, water - height - 5], [x + 4, water - height]], material('#4c3420'), plain)
  for (const dy of [12, 20]) c.rect(x - 3, water - dy, x + 3, water - dy, solid('#3a2a1a'), flat)
  c.ellipse(x, water, 8, 2.2, shades('#e8e8e0', '#ffffff', '#c8c8bc'), plain)
  c.line([x + 5, water + 1], [x + 20, water + 3], 1, solid('#dcdcd0'), flat)
}

/** A coil of rope on the bank: stacked loops with dark gaps between, a hole in the middle, its end tied off. */
const ropeCoil = (c, x, y, [tx, ty]) => {
  const rope = shades('#c8b07a', '#e8d0a0', '#8a7448', '#5a4a2a')
  for (let i = 0; i < 3; i++) {
    c.ellipse(x, y - i * 3, 12 - i, 4.5 - i * 0.3, rope)
    c.ellipse(x, y - i * 3 - 1, 8 - i, 2.4 - i * 0.2, solid('#4a3c24'), flat)
  }
  c.ellipse(x, y - 7, 9, 3, rope)
  c.ellipse(x, y - 7.5, 5, 1.4, solid('#3a2e1c'), flat)
  c.line([x + 10, y - 7], [tx, ty], 1.5, rope, plain)
}

/**
 * A willow on the riverbank: a leaning trunk, a dark crown, and long strands of leaves hanging
 * straight down from it (the lit ones on the left, toward the light).
 */
const willow = (c, x, ground) => {
  c.line([x, ground], [x + 8, ground - 60], 9, shades('#4a3828', '#64503a', '#32261a', '#22180e'), plain)
  c.ellipse(x + 10, ground - 70, 32, 20, shades('#4a6a3e', '#5e8050', '#3a5432'), plain)
  for (let i = 0; i < 26; i++) {
    const sx = x - 22 + i * 2.6
    const top = ground - 70 + Math.abs(sx - x - 10) * 0.35
    const length = 26 + noise(i, 60, x) * 34
    const color = sx < x + 2 ? '#7aa060' : i % 3 ? '#5a7e48' : '#44643a'
    c.line([sx, top], [sx + 1, top + length], 1.6, solid(color), flat)
  }
}

const swollenFord = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 124, ['#5e6876', '#76808c', '#8e98a2', '#a8b0b6'])
  for (const [x, y, w] of [[50, 24, 130], [190, 14, 150], [330, 30, 140], [120, 56, 100], [280, 62, 110]]) cloud(c, x, y, w, shades('#7a8490', '#929ca6', '#5e6874'))
  ridge(c, hills(81, 106, 24, 60), 124, { base: '#7a8a90', lit: '#8e9ca0', rim: '#a0acb0' })
  pineRow(c, 122, 28, 46, 14, shades('#4a6a5a', '#5a7a68', '#3a5a4a'), 82)
  // The far bank: mud and grass, the trail climbing away on the other side.
  gradient(c, 0, 118, WIDTH - 1, 132, ['#5a7a44', '#4e6e3c', '#6a5a40'])
  c.polygon([[184, 118], [190, 118], [208, 132], [170, 132]], solid('#8a7252'), flat)
  torrent(c, 130, 184, 83)
  // The ford: a line of stones across the river, all but under, and its post half drowned.
  for (const [x, y, r] of [[120, 146, 8], [162, 151, 9], [204, 157, 10], [252, 164, 11], [302, 172, 12]]) washedStone(c, x, y, r)
  fordPost(c, 228, 158, 30)
  // A branch torn off upstream, tumbling along in the current.
  c.line([58, 166], [92, 160], 3, shades('#4a3828', '#64503a', '#32261a'), plain)
  c.line([72, 163], [80, 154], 2, shades('#4a3828', '#64503a', '#32261a'), plain)
  for (const [lx, ly] of [[80, 153], [84, 156], [92, 159]]) c.ellipse(lx, ly, 2.5, 1.6, material('#5a8040'), plain)
  // The near bank: wet mud at the water's edge, then grass, and the trail running down into the river.
  c.polygon([[0, 184], [WIDTH, 178], [WIDTH, HEIGHT], [0, HEIGHT]], shades('#5a4a36', '#6e5c44', '#44382a'), plain)
  gradient(c, 0, 192, WIDTH - 1, HEIGHT - 1, ['#4e6a38', '#445e30', '#3a5228'])
  const onTrail = road(c, 212, 180, 14, 190, 60, shades('#7a6246', '#8e7658', '#5e4c36', '#44382a'), 84)
  for (let x = 0; x < WIDTH; x++) if (noise(x, 1, 85) > 0.3) c.set(x, 183 - Math.round(x * 0.016), '#e8e8e0')
  tufts(c, 194, HEIGHT, ['#6a8a4c', '#2e4826', '#7a9e58'], 160, 86, onTrail)
  // A willow on the near bank with a rope coiled at its foot, one end already tied round the trunk.
  willow(c, 36, 214)
  ropeCoil(c, 84, 208, [42, 196])
  c.rect(38, 194, 46, 197, material('#c8b07a'), plain)
  // Cattails bent over by the flood, and a cold drizzle over everything.
  for (const rx of [300, 334, 358]) {
    for (let i = 0; i < 4; i++) {
      const top = [rx + i * 4 + 8, 176 + i * 3]
      c.line([rx + i * 4, 204], top, 1.5, shades('#4a5a34', '#5a6a40', '#3a4a28'), plain)
      if (i % 2 === 0) c.ellipse(top[0], top[1] + 2, 1.6, 3.5, shades('#6a4a2e', '#866244', '#4c3420'), plain)
    }
  }
  rain(c, 220, 0.25, ['#a8b4c0', '#8a96a4'], 87)
}

// ---------------------------------------------------------------------------
// The lost mapmaker: a thin, tired mapmaker on the open heath, a satchel of charts at her feet.
// ---------------------------------------------------------------------------

/** A sheet of parchment with a coastline, dotted paths and a red cross, between four corners. */
const chart = (c, corners, seed) => {
  c.polygon(corners, shades('#e8d8a8', '#f4e8c0', '#c8b484', '#8a7448'))
  const xs = corners.map((p) => p[0])
  const ys = corners.map((p) => p[1])
  const box = { x0: Math.min(...xs) + 2, y0: Math.min(...ys) + 2, x1: Math.max(...xs) - 2, y1: Math.max(...ys) - 2 }
  const onPaper = (x, y) => ['#e8d8a8', '#f4e8c0', '#c8b484'].includes(c.pixels[y]?.[x])
  // A wavy coastline down one side and a winding path of dashes across.
  for (let y = box.y0; y <= box.y1; y++) {
    const x = Math.round(box.x0 + (box.x1 - box.x0) * 0.3 + smoothNoise(y, seed, 5) * 5)
    if (onPaper(x, y)) c.set(x, y, '#6a7a9a')
  }
  for (let x = box.x0; x <= box.x1; x += 2) {
    const y = Math.round(box.y0 + (box.y1 - box.y0) * 0.55 + Math.sin(x * 0.4) * 2)
    if (onPaper(x, y)) c.set(x, y, '#8a5a3a')
  }
  const [rx, ry] = [Math.round(box.x1 - 4), Math.round(box.y0 + 3)]
  c.dots([[rx - 1, ry - 1], [rx + 1, ry - 1], [rx, ry], [rx - 1, ry + 1], [rx + 1, ry + 1]], '#b83a34')
}

/** A rolled chart: a cylinder of parchment with a darker rolled end and a ribbon tie. */
const scroll = (c, [x0, y0], [x1, y1], ribbon) => {
  c.line([x0, y0], [x1, y1], 5, shades('#e0cc98', '#f4e4b8', '#b8a070', '#7a6844'))
  c.ellipse(x1, y1, 2.6, 2.6, shades('#c8b080', '#d8c498', '#9a8458'))
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
  c.line([mx, my - 3], [mx, my + 3], 1.5, solid(ribbon), flat)
}

/** A worn leather satchel lying open, charts spilling out of it. */
const satchel = (c, x, y) => {
  scroll(c, [x - 20, y - 14], [x + 4, y - 24], '#b83a34')
  scroll(c, [x - 8, y - 10], [x + 18, y - 18], '#3a5a9a')
  c.polygon([[x - 16, y - 16], [x + 16, y - 16], [x + 18, y], [x - 18, y]], shades('#7a4a2a', '#96603a', '#5a341c', '#3a2010'))
  c.polygon([[x - 16, y - 16], [x + 16, y - 16], [x + 10, y - 8], [x - 10, y - 8]], shades('#6a3e22', '#845032', '#4a2a16'), plain)
  c.rect(x - 2, y - 10, x + 2, y - 6, material('#c8a040'))
  c.ellipse(x + 26, y - 4, 10, 2.5, shades('#5a341c', '#5a341c', '#5a341c', '#5a341c'))
  c.ellipse(x + 26, y - 4, 8, 1.2, solid('#7a6c4a'), flat)
  scroll(c, [x + 22, y + 2], [x + 46, y - 2], '#e2b848')
}

/** A bare, twisted heath tree, bent over by the wind, its branches reaching right. */
const windblownTree = (c, x, ground) => {
  const wood = shades('#4a3a30', '#62503e', '#32261e')
  c.line([x, ground], [x + 10, ground - 40], 6, wood, plain)
  c.line([x + 10, ground - 40], [x + 30, ground - 62], 4, wood, plain)
  for (const [sx, sy, ex, ey] of [[x + 10, ground - 40, x + 44, ground - 44], [x + 22, ground - 54, x + 52, ground - 60], [x + 30, ground - 62, x + 58, ground - 74], [x + 18, ground - 48, x + 6, ground - 66], [x + 40, ground - 45, x + 54, ground - 52]]) c.line([sx, sy], [ex, ey], 2, wood, plain)
}

const mapmaker = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 130, ['#5e7eae', '#7e96be', '#b0aebc', '#dcc0a8', '#eed2a8'])
  glow(c, 96, 116, 60, '#ffe0a0', 0.35)
  c.ellipse(96, 116, 14, 14, shades('#fff2c0', '#fffbe0', '#ffd890'), flat)
  for (const [x, y, w] of [[70, 44, 110], [300, 30, 90]]) cloud(c, x, y, w, shades('#c8b4b8', '#e8d0c8', '#9e94a8'))
  peak(c, 260, 52, 90, 122, '#8a8ea8', '#6a6e8a', '#e8e8f0')
  peak(c, 340, 70, 70, 122, '#7a7e98', '#5e627e', '#d8dae6')
  peak(c, 170, 80, 60, 122, '#7a7e98', '#5e627e')
  mist(c, 100, 126, '#dcc8b4', 0.4)
  ridge(c, hills(91, 130, 16, 50), 150, { base: '#7a6478', lit: '#8e7888' })
  // The heath: heather in purple patches over brown, coarse grass, and a worn sheep track.
  gradient(c, 0, 138, WIDTH - 1, HEIGHT - 1, ['#8a7a58', '#7a6c4a', '#6a5e40', '#5a5036'])
  specks(c, { x0: 0, y0: 140, x1: WIDTH, y1: HEIGHT }, ['#8a5a8a', '#a06a9a', '#6a4a6a'], 2400, 92, (x, y) => noise(x >> 3, y >> 2, 93) > 0.45)
  const onTrack = road(c, 250, 138, 5, 310, 30, shades('#9a8a6a', '#aa9a7a', '#7a6c50', '#5a5038'), 94)
  tufts(c, 140, HEIGHT, ['#a09a5a', '#6a6a3a', '#b4aa6a'], 260, 95, onTrack)
  windblownTree(c, 30, 160)
  for (const [bx, by, r] of [[120, 204, 16], [344, 192, 10], [70, 178, 7]]) boulder(c, bx, by, r, r * 0.6, shades('#8a8680', '#a8a49c', '#6a6660', '#4a4844'))
  // Her cold campfire: a ring of stones round grey ash and a few burnt sticks, long gone out.
  c.ellipse(262, 196, 11, 3, solid('#5a5650'), flat)
  specks(c, { x0: 253, y0: 194, x1: 271, y1: 199 }, ['#b0aca6', '#8a8680'], 30, 96)
  for (const [sx, ex] of [[255, 266], [258, 270]]) c.line([sx, 197], [ex, 194], 1.5, solid('#2a2420'), flat)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    c.ellipse(262 + Math.cos(a) * 13, 196 + Math.sin(a) * 4, 2.6, 1.8, shades('#8a8680', '#a8a49c', '#6a6660'))
  }
  satchel(c, 138, 206)
  // The mapmaker: thin, hat pulled low, coat patched, turning the party a worried look over her chart.
  person(c, 208, 206, { skin: '#d4a07c', hair: '#8a5a34', shirt: '#4e6a5a', pants: '#5a4e40', boots: '#3a2a1e', hat: '#5a4634', belt: '#3a2a1a', facing: -1, scale: 1.9 }, { frontHand: [17, 28], backHand: [6, 30], mood: 'worried' })
  c.rect(212, 164, 216, 168, material('#8a5a3a'), plain)
  // Her hair in a long braid down her back, tied with a scrap of red cloth.
  c.line([216, 124], [222, 150], 3, shades('#8a5a34', '#a06e44', '#6a4226'), plain)
  c.rect(220, 150, 223, 152, material('#b83a34'), plain)
  c.rect(198, 184, 201, 188, material('#6a5442'), plain)
  chart(c, [[168, 136], [198, 140], [196, 162], [166, 158]], 97)
  c.ellipse(175, 153, 3.6, 3.6, material('#d4a07c'), plain)
  c.ellipse(196, 149, 3.6, 3.6, material('#c0906e'), plain)
  // A walking staff stuck in the ground beside her.
  c.line([232, 208], [240, 124], 2.5, shades('#7a5634', '#9a7448', '#54391f'), plain)
  // A hawk circling high over the heath.
  c.dots([[220, 64], [221, 65], [222, 65], [223, 65], [224, 64], [222, 66], [217, 63], [227, 63]], '#3a3040')
}

// ---------------------------------------------------------------------------
// Dice by the roadside: two card sharps running a game on an upturned barrel.
// ---------------------------------------------------------------------------

/** A die seen from above and in front: a white front face with its pips, a lit top and a shaded side. */
const die = (c, x, y, size, pips) => {
  const d = Math.round(size * 0.4)
  c.polygon([[x, y], [x + size, y], [x + size + d, y - d], [x + d, y - d]], solid('#fffaf0'), flat)
  c.polygon([[x + size, y], [x + size + d, y - d], [x + size + d, y + size - d], [x + size, y + size]], solid('#b8b0a0'), flat)
  c.rect(x, y, x + size - 1, y + size - 1, solid('#ece4d0'), flat)
  const spot = (u, v) => c.set(Math.round(x + u * (size - 1)), Math.round(y + v * (size - 1)), '#1a1420')
  const faces = {
    1: [[0.5, 0.5]],
    3: [[0.2, 0.2], [0.5, 0.5], [0.8, 0.8]],
    4: [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]],
    5: [[0.2, 0.2], [0.8, 0.2], [0.5, 0.5], [0.2, 0.8], [0.8, 0.8]],
    6: [[0.2, 0.2], [0.8, 0.2], [0.2, 0.5], [0.8, 0.5], [0.2, 0.8], [0.8, 0.8]],
  }
  for (const [u, v] of faces[pips]) spot(u, v)
}

/** A stack of copper coins: flat rounds one on another, each with a lit rim. */
const coinStack = (c, x, y, count) => {
  for (let i = 0; i < count; i++) c.ellipse(x, y - i * 2, 4, 1.6, shades('#c87a3a', '#e8a060', '#8a4a20', '#5a2e12'))
}

/** An upturned barrel used as a table: staves, iron hoops, and a green cloth thrown over the top. */
const barrelTable = (c, x, ground) => {
  c.rect(x - 20, ground - 34, x + 20, ground, shades('#7a5230', '#946640', '#5a3a20', '#3a2412'))
  for (let sx = x - 14; sx < x + 20; sx += 7) c.line([sx, ground - 33], [sx, ground - 1], 1, solid('#4a3018'), flat)
  for (const hy of [ground - 28, ground - 8]) c.rect(x - 21, hy, x + 21, hy + 2, shades('#5a5e6a', '#7a7e8a', '#3e424c'))
  c.ellipse(x, ground - 35, 21, 6, shades('#7a5230', '#946640', '#5a3a20'))
  c.polygon([[x - 24, ground - 38], [x + 24, ground - 38], [x + 22, ground - 24], [x + 14, ground - 28], [x + 4, ground - 22], [x - 8, ground - 27], [x - 18, ground - 23]], shades('#2e6a4a', '#3e8260', '#1e4a34', '#123224'))
}

/** A quiver of the party's arrows leaning on the barrel, staked on the game. */
const quiver = (c, x, ground) => {
  for (let i = 0; i < 6; i++) {
    const top = [x - 6 + i * 2.4, ground - 44 - (i % 2) * 3]
    c.line([x - 3 + i, ground - 20], top, 1, solid('#c8b080'), flat)
    c.dots([top, [top[0] - 1, top[1] + 1], [top[0] + 1, top[1] + 1]], i % 2 ? '#e8e0e8' : '#b83a34')
  }
  c.polygon([[x - 6, ground - 30], [x + 5, ground - 32], [x + 7, ground], [x - 3, ground]], shades('#6a3e22', '#845032', '#4a2a16', '#2e1a0c'))
  c.line([x - 5, ground - 24], [x + 6, ground - 26], 1, solid('#c8a040'), flat)
}

/** A covered wagon parked off the road: a canvas hood on hoops over a wooden bed, spoked wheels. */
const coveredWagon = (c, x, ground) => {
  const wood = shades('#6a4a2e', '#866244', '#4c3420', '#32220f')
  c.rect(x - 40, ground - 24, x + 40, ground - 12, wood)
  c.polygon([[x - 38, ground - 24], [x - 34, ground - 52], [x - 18, ground - 60], [x + 18, ground - 60], [x + 34, ground - 52], [x + 38, ground - 24]], shades('#d8ccb0', '#ece2c8', '#aea288', '#7e745e'))
  for (const hx of [-22, 0, 22]) c.line([x + hx, ground - 59], [x + hx * 1.5, ground - 25], 1, solid('#aea288'), flat)
  c.polygon([[x - 38, ground - 24], [x - 34, ground - 50], [x - 30, ground - 46], [x - 33, ground - 24]], solid('#5a5040'), flat)
  for (const wx of [x - 26, x + 26]) {
    c.ellipse(wx, ground - 8, 9, 9, wood)
    c.ellipse(wx, ground - 8, 6, 6, solid('#5c903e'), flat)
    for (let a = 0; a < 6; a++) c.line([wx, ground - 8], [wx + Math.cos(a) * 6, ground - 8 + Math.sin(a) * 6], 1, wood, flat)
    c.ellipse(wx, ground - 8, 2, 2, material('#5a5e6a'))
  }
  c.line([x + 40, ground - 16], [x + 64, ground - 6], 2, wood, plain)
}

const roadsideDice = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 130, ['#5e96cc', '#7aaedc', '#9cc4e4', '#c4dcea'])
  cloud(c, 300, 34, 90, shades('#f4f8fc', '#ffffff', '#cfdcea'))
  ridge(c, hills(101, 112, 24, 70), 130, { base: '#8aa8b4', lit: '#a2bcc4', rim: '#b8ccd2' })
  ridge(c, hills(102, 124, 14, 50), 135, { base: '#6a9468', lit: '#80aa78' })
  for (let i = 0; i < 7; i++) leafyTree(c, 30 + i * 56 + noise(i, 1, 103) * 20, 130, 16 + noise(i, 2, 103) * 10, shades('#3e6a3e', '#56844a', '#2a4c2e'), material('#4a3624'))
  gradient(c, 0, 128, WIDTH - 1, HEIGHT - 1, ['#6a9e4a', '#5c903e', '#4c7e34', '#3e6c2a'])
  const onRoad = road(c, 60, 128, 8, 250, 110, shades('#a08458', '#b89c70', '#806640', '#5e4a2e'), 104)
  tufts(c, 130, HEIGHT, ['#80b056', '#3a6226', '#94c264'], 300, 105, onRoad)
  coveredWagon(c, 318, 162)
  // A painted sign nailed to a post: a pair of dice, and "GAME" in little dark marks.
  c.rect(92, 150, 94, 190, material('#5a3e24'))
  c.rect(74, 146, 112, 164, shades('#b89060', '#d0a878', '#8a6a40', '#5a4428'))
  die(c, 80, 152, 6, 5)
  die(c, 90, 154, 6, 3)
  for (let i = 0; i < 3; i++) fill(c, 101 + i * 3, 155, 102 + i * 3, 159, '#3e2c1a')
  // The game: the barrel table, the stakes on it, and the two sharps either side.
  person(c, 146, 204, { skin: '#c8906a', hair: '#2a1a10', shirt: '#9a2a26', pants: '#3a3a4a', boots: '#2a1e14', hat: '#2a2a34', belt: '#1a1a22', facing: 1, scale: 1.75 }, { frontHand: [20, 24], backHand: [-8, 18], mood: 'calm' })
  c.polygon([[146, 116], [138, 104], [150, 112]], material('#e2b848'), plain)
  person(c, 252, 204, { skin: '#e0b090', hair: '#7a4a24', shirt: '#3a4a3a', pants: '#4a3a2a', boots: '#2a1e14', belt: '#3a2a1a', facing: -1, scale: 1.75 }, { frontHand: [12, 56], backHand: [10, 26], mood: 'calm' })
  barrelTable(c, 198, 206)
  quiver(c, 228, 208)
  coinStack(c, 186, 170, 4)
  coinStack(c, 194, 172, 2)
  die(c, 200, 166, 6, 6)
  die(c, 209, 168, 6, 4)
  // The dice cup held high, and one die still tumbling through the air with little motion dashes.
  c.polygon([[226, 92], [236, 92], [234, 106], [228, 106]], shades('#6a3e22', '#845032', '#4a2a16', '#2e1a0c'))
  die(c, 214, 110, 6, 1)
  c.dots([[222, 104], [224, 102], [226, 100]], '#fffaf0')
  // A few copper coins dropped in the dirt, glinting.
  c.dots([[172, 210], [173, 210], [262, 212], [263, 212]], '#e8a060')
}

// ---------------------------------------------------------------------------
// The fever camp: sick travellers in a camp of patched tents, a yellow fever flag on a pole.
// ---------------------------------------------------------------------------

/** A patched canvas tent: a triangle front with a dark opening, its side running back, ropes to pegs. */
const tent = (c, x, ground, w, h, canvas) => {
  const cloth = shades(canvas, tint(canvas, 0.25), tint(canvas, -0.25), tint(canvas, -0.5))
  c.polygon([[x, ground - h], [x + w * 0.9, ground - h - 6], [x + w * 1.3, ground - 4], [x + w / 2, ground]], shades(tint(canvas, -0.2), tint(canvas, -0.1), tint(canvas, -0.35), tint(canvas, -0.55)))
  c.polygon([[x, ground - h], [x + w / 2, ground], [x - w / 2, ground]], cloth)
  c.polygon([[x, ground - h + 10], [x + w * 0.16, ground], [x - w * 0.16, ground]], solid('#1a1610'), flat)
  c.rect(x - w * 0.3, ground - h * 0.4, x - w * 0.18, ground - h * 0.3, material(tint(canvas, -0.15)), plain)
  c.rect(x + w * 0.62, ground - h * 0.55, x + w * 0.78, ground - h * 0.42, material(tint(canvas, 0.1)), plain)
  for (const [tx, px] of [[x - w * 0.25, x - w * 0.8], [x + w * 1.1, x + w * 1.55]]) {
    c.line([tx, ground - h * 0.5], [px, ground + 2], 1, solid('#8a7a5a'), flat)
    c.rect(px - 1, ground, px + 1, ground + 3, material('#5a4a30'), flat)
  }
  c.line([x, ground - h - 6], [x, ground - h], 1.5, solid('#4a3a2a'), flat)
}

/** A campfire: a ring of stones, crossed logs and flames, with a warm glow around it. */
const campfire = (c, x, y) => {
  glow(c, x, y - 8, 46, '#ffb060', 0.35)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    c.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 4, 3, 2, shades('#7a7470', '#9a948e', '#5a5450'))
  }
  c.line([x - 10, y + 1], [x + 8, y - 3], 3, shades('#5a3a22', '#74502e', '#3e2614'), plain)
  c.line([x + 10, y + 1], [x - 8, y - 3], 3, shades('#4a3020', '#64402a', '#2e1a0e'), plain)
  c.polygon([[x - 8, y - 1], [x - 5, y - 12], [x - 2, y - 6], [x, y - 18], [x + 3, y - 8], [x + 6, y - 13], [x + 8, y - 1]], solid('#e8641e'), flat)
  c.polygon([[x - 4, y - 1], [x - 2, y - 8], [x, y - 12], [x + 2, y - 7], [x + 4, y - 1]], solid('#ffc040'), flat)
  c.polygon([[x - 1, y - 1], [x, y - 6], [x + 1, y - 1]], solid('#fff4c0'), flat)
}

/** An iron pot hanging from a tripod of sticks over the fire, steam curling up. */
const potOnTripod = (c, x, y) => {
  const stick = shades('#5a3a22', '#74502e', '#3e2614')
  for (const [bx, by] of [[x - 18, y + 4], [x + 18, y + 4], [x + 4, y + 8]]) c.line([bx, by], [x, y - 40], 2, stick, plain)
  c.line([x, y - 40], [x, y - 24], 1, solid('#3a3a40'), flat)
  c.ellipse(x, y - 18, 8, 7, shades('#3a3a42', '#56565e', '#26262c'))
  c.rect(x - 9, y - 25, x + 9, y - 23, material('#46464e'), plain)
  for (let i = 0; i < 5; i++) c.ellipse(x - 2 + Math.sin(i * 1.3) * 4, y - 32 - i * 7, 3 + i * 0.6, 2.4 + i * 0.4, shades('#c8d0c0', '#dce4d4', '#a8b0a0'), plain)
}

/** A sick traveller lying on a bedroll, a blanket pulled up, a wet cloth on the brow and eyes shut. */
const sickTraveller = (c, x, y, blanket) => {
  c.ellipse(x, y, 36, 6, shades('#6a5a44', '#7e6e56', '#54463a'))
  c.ellipse(x - 34, y - 3, 9, 4, shades('#d8d0c0', '#ece4d4', '#b8b0a0'))
  c.polygon([[x - 22, y - 8], [x + 30, y - 6], [x + 34, y + 2], [x - 22, y + 4]], shades(blanket, tint(blanket, 0.25), tint(blanket, -0.3), tint(blanket, -0.5)))
  c.rect(x - 22, y - 9, x - 18, y + 3, material(tint(blanket, 0.35)), plain)
  for (const fx of [-8, 6, 20]) c.line([x + fx, y - 7], [x + fx + 3, y + 3], 1, solid(tint(blanket, -0.35)), flat)
  // The head on the pillow: pale and sweating, dark hair, eyes shut, a damp cloth across the brow.
  c.ellipse(x - 29, y - 8, 6, 5.5, shades('#d0aa8a', '#e4c0a0', '#b08a6a', '#7a5e46'))
  c.polygon([[x - 36, y - 6], [x - 35, y - 12], [x - 30, y - 14], [x - 29, y - 11], [x - 33, y - 9], [x - 33, y - 5]], material('#3a2a1e'), plain)
  c.rect(x - 30, y - 14, x - 24, y - 13, material('#e8e8e0'), flat)
  c.line([x - 28, y - 9], [x - 26, y - 9], 1, solid('#5a4030'), flat)
  c.dots([[x - 23, y - 11], [x - 22, y - 9]], '#9fd8ff')
  c.dots([[x - 26, y - 5], [x - 25, y - 5]], '#8a5a4a')
}

/** A traveller sitting hunched by the fire, wrapped to the chin in a blanket. */
const wrappedTraveller = (c, x, y) => {
  const wool = shades('#6a5a7a', '#7e6e8e', '#54466a', '#3a304a')
  c.polygon([[x - 9, y - 30], [x + 10, y - 30], [x + 15, y - 14], [x + 17, y], [x - 16, y], [x - 14, y - 16]], wool)
  for (const fx of [-6, 1, 8]) c.line([x + fx, y - 26], [x + fx * 1.5, y - 1], 1, solid('#4a3e5a'), flat)
  c.line([x - 9, y - 30], [x + 10, y - 30], 2, solid('#8e7e9e'), flat)
  c.ellipse(x + 11, y - 12, 3, 2.6, shades('#c8a088', '#dcb49a', '#a88068'))
  c.ellipse(x + 1, y - 36, 6, 6.5, shades('#c8a088', '#dcb49a', '#a88068', '#7a5a48'))
  c.polygon([[x - 6, y - 37], [x - 3, y - 43], [x + 5, y - 43], [x + 8, y - 36], [x + 3, y - 39]], material('#5a4a3a'), plain)
  c.dots([[x + 1, y - 36], [x + 4, y - 36]], '#2a2028')
  c.line([x + 1, y - 32], [x + 4, y - 32], 1, solid('#7a5a48'), flat)
}

const feverCamp = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 130, ['#3e4a5e', '#5a6670', '#7e8674', '#a8a47a'])
  for (const [x, y, w] of [[90, 30, 110], [290, 44, 120]]) cloud(c, x, y, w, shades('#6a7270', '#808874', '#545c5e'))
  pineRow(c, 112, 40, 64, 16, shades('#4a5a4a', '#56665a', '#3e4e40'), 111)
  pineRow(c, 128, 56, 86, 24, shades('#2e4032', '#3a4e3c', '#223428'), 112)
  gradient(c, 0, 124, WIDTH - 1, HEIGHT - 1, ['#5a6a40', '#4e5e38', '#424e30', '#36422a'])
  tufts(c, 126, HEIGHT, ['#6a7a4a', '#2e3a22', '#7a8a52'], 260, 113)
  // The tents and, beside them, the yellow flag every traveller knows means fever: keep away.
  tent(c, 60, 150, 58, 46, '#b4a888')
  tent(c, 300, 146, 52, 40, '#a89c80')
  tent(c, 178, 136, 40, 30, '#9c9278')
  c.rect(236, 80, 237, 150, material('#5a4a30'), flat)
  c.polygon([[238, 82], [266, 86], [260, 93], [267, 100], [238, 98]], shades('#e0c030', '#f4dc60', '#b89a20', '#7a6414'))
  campfire(c, 190, 190)
  potOnTripod(c, 190, 190)
  sickTraveller(c, 96, 200, '#7a4a3a')
  sickTraveller(c, 316, 188, '#3a5a6a')
  wrappedTraveller(c, 238, 200)
  // A stack of firewood and a water bucket by the nearest tent.
  for (let i = 0; i < 4; i++) c.line([20 + (i % 2) * 4, 180 - i * 4], [46 + (i % 2) * 4, 178 - i * 4], 4, shades('#6a4a2e', '#866244', '#4c3420'), plain)
  c.polygon([[138, 160], [150, 160], [148, 172], [140, 172]], shades('#7a5a3a', '#94704a', '#5a3e26'))
  c.rect(138, 162, 150, 163, material('#5a5e6a'), flat)
  // A sickly green haze hanging low over the camp.
  mist(c, 120, 176, '#b8c07a', 0.35)
}

// ---------------------------------------------------------------------------
// Bone fishers: skeletons in a boat hauling nets of the drowned out of a dark lake at night.
// ---------------------------------------------------------------------------

/** A skeleton's skull at any spot (the skull helper places it by a figure's feet, so fake the feet). */
const skullAt = (c, x, y, k, eye) => skull(c, (dx, dy) => [x + dx * k, y + (dy + 52) * k], k, eye)

/** A skeleton leaning from its hips toward a point: a bent spine, ribs, a skull and two arms reaching out. */
const leaningSkeleton = (c, [hx, hy], [nx, ny], hands, k, eye) => {
  c.line([hx, hy], [nx, ny], 1.8 * k, BONE)
  for (let i = 1; i <= 4; i++) {
    const t = 0.35 + i * 0.13
    const [rx, ry] = [hx + (nx - hx) * t, hy + (ny - hy) * t]
    c.line([rx - 5 * k, ry + 1], [rx + 5 * k, ry - 1], 1.3 * k, BONE)
  }
  c.ellipse(hx, hy, 5 * k, 2.4 * k, BONE)
  for (const [ax, ay] of hands) {
    const elbow = [(nx + ax) / 2 + 2 * k, (ny + ay) / 2 + 3 * k]
    c.line([nx, ny + 2 * k], elbow, 1.8 * k, BONE)
    c.line(elbow, [ax, ay], 1.6 * k, BONE)
    c.ellipse(ax, ay, 1.8 * k, 1.6 * k, BONE)
  }
  skullAt(c, nx + (nx - hx) * 0.12, ny - 6 * k, k, eye)
}

/** The rowboat: a dark wooden hull with plank lines and a lighter top rail, drawn over the skeletons' hips. */
const rowboat = (c, x, water) => {
  c.polygon([[x - 64, water - 18], [x + 60, water - 20], [x + 72, water - 28], [x + 56, water + 2], [x - 52, water + 4]], shades('#3e3026', '#54423a', '#2a2018', '#1a140e'))
  for (const dy of [-10, -3]) c.line([x - 58, water + dy], [x + 60, water + dy - 2], 1, solid('#22180e'), flat)
  c.line([x - 64, water - 18], [x + 60, water - 20], 2, solid('#6a5444'), flat)
}

/** A net hanging over the side into the water: rope mesh, with pale drowned shapes caught in it. */
const drownedNet = (c, x0, x1, top, water) => {
  const inNet = (x, y) => y >= top && y <= water + 14 && x >= x0 + (y - top) * 0.5 && x <= x1 - (y - top) * 0.2
  // The drowned in the net: pale, grey-green hands and faces half under the water.
  for (const [dx, dy] of [[0.35, 0.4], [0.6, 0.6], [0.45, 0.85]]) {
    const cx = x0 + (x1 - x0) * dx
    const cy = top + (water + 14 - top) * dy
    c.ellipse(cx, cy, 5, 4.5, shades('#8a9a8e', '#a4b4a6', '#6a7a70', '#4a5a50'))
    c.dots([[cx - 2, cy], [cx + 2, cy]], '#2a3430')
  }
  for (let y = top; y <= water + 14; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!inNet(x, y)) continue
      const one = (x + y) % 6 === 0
      const other = (x - y + 600) % 6 === 0
      if (one || other) c.set(x, y, y > water ? '#4a5a5a' : one && other ? '#c8c0a0' : '#8a8468')
    }
  }
  // Pale hands reaching up through the mesh, fingers spread.
  for (const [hx, hy, lean] of [[x0 + 16, top + 8, -4], [x0 + 34, top + 2, 3]]) {
    c.line([hx, hy + 18], [hx + lean, hy], 2.6, shades('#8a9a8e', '#a4b4a6', '#6a7a70'))
    c.ellipse(hx + lean, hy - 1, 2.6, 2.2, shades('#9aaa9e', '#b4c4b6', '#7a8a80'), plain)
    for (const f of [-2, 0, 2]) c.line([hx + lean + f, hy - 2], [hx + lean + f * 1.6, hy - 6], 1, solid('#a4b4a6'), flat)
  }
  for (let i = 0; i < 6; i++) c.dots([[x0 + 6 + i * 6, water - 4 + (i % 3)], [x0 + 6 + i * 6, water - 2 + (i % 3)]], '#8ab0c0')
}

const boneFishers = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 120, ['#060a16', '#0c1428', '#142038', '#1c2c46'])
  stars(c, 110, 100, 121)
  glow(c, 86, 40, 40, '#a8c8d8', 0.2)
  c.ellipse(86, 40, 12, 12, shades('#e8ecd8', '#fffbe8', '#c8ccb8'), flat)
  c.dots([[82, 36], [83, 36], [90, 43], [88, 38]], '#c8ccb8')
  // The far shore: a low black line of hills and dead trees.
  ridge(c, hills(122, 112, 12, 40), 124, { base: '#0e1624', lit: '#121c2c' })
  for (const [tx, h] of [[40, 30], [150, 24], [300, 34], [352, 20]]) {
    c.line([tx, 120], [tx + 2, 120 - h], 2, solid('#0a101c'), flat)
    c.line([tx + 1, 120 - h * 0.6], [tx + 10, 120 - h * 0.9], 1, solid('#0a101c'), flat)
    c.line([tx + 1, 120 - h * 0.4], [tx - 8, 120 - h * 0.7], 1, solid('#0a101c'), flat)
  }
  // The lake: black water, the moon's broken path across it, slow ripples.
  gradient(c, 0, 120, WIDTH - 1, HEIGHT - 1, ['#121e30', '#0e1828', '#0a1220', '#080e18'])
  for (let y = 122; y < HEIGHT; y += 3) c.line([70 + noise(y, 0, 123) * 20, y], [92 + noise(y, 1, 123) * 24, y], 1, solid('#5a6a7a'), flat)
  for (let i = 0; i < 60; i++) {
    const y = 124 + Math.floor(noise(i, 1, 124) * 90)
    const x = Math.floor(noise(i, 2, 124) * WIDTH)
    c.line([x, y], [x + 4 + (y - 120) * 0.08, y], 1, solid('#1e2e44'), flat)
  }
  mist(c, 104, 140, '#4a5a70', 0.4)
  // The boat: a skeleton at the oars, two more heaving the net up over the side, a green lamp at the bow.
  const water = 170
  glow(c, 300, 124, 60, '#5aff9a', 0.3)
  c.line([296, 152], [304, 116], 1.5, solid('#2a2018'), flat)
  c.rect(300, 114, 308, 124, shades('#7dffb0', '#c8ffe0', '#3aa86a'), plain)
  c.rect(299, 112, 309, 113, material('#2a2a30'), flat)
  drownedNet(c, 130, 196, 148, water)
  leaningSkeleton(c, [206, 156], [190, 128], [[172, 146], [180, 150]], 1.2, '#7dffb0')
  leaningSkeleton(c, [240, 156], [226, 126], [[194, 148], [206, 148]], 1.2, '#7dffb0')
  leaningSkeleton(c, [282, 154], [290, 128], [[276, 140], [278, 144]], 1.1, '#7dffb0')
  c.line([262, 134], [320, 176], 2, shades('#5a4a3a', '#6a5a4a', '#3a2e24'), plain)
  rowboat(c, 236, water)
  // Ripples spreading from the boat, lit green by the lamp on one side.
  for (const [rx, ry, w] of [[236, 176, 80], [236, 184, 96], [320, 180, 20]]) {
    for (let x = rx - w; x <= rx + w; x += 3) c.set(x, ry + Math.round(Math.sin(x * 0.2)), x > 260 ? '#3a8a6a' : '#2a3a52')
  }
  // The near bank where the party hides: black mud and reeds against the water.
  c.polygon([[0, 180], [60, 186], [120, 206], [140, HEIGHT], [0, HEIGHT]], shades('#141a18', '#1e2622', '#0c100e'), plain)
  for (const rx of [8, 30, 56, 88, 350, 366]) {
    for (let i = 0; i < 4; i++) {
      const top = [rx + i * 3 - 3, 150 + i * 6 + (rx % 7)]
      c.line([rx + i * 3, rx > 300 ? 216 : 200 + i * 2], top, 1.5, shades('#1e2a22', '#2a382c', '#141c16'), plain)
    }
  }
  vignette(c, '#03050c', 0.6)
}

// ---------------------------------------------------------------------------
// The mourning procession: hooded mourners carry biers at dusk, and the dead on them sit up.
// ---------------------------------------------------------------------------

/**
 * A hooded mourner walking left, about 56 pixels tall: a long robe, a pointed hood with only
 * darkness inside, and one sleeve raised to the shoulder to carry a bier pole.
 */
const mourner = (c, x, ground, robe) => {
  const cloth = shades(robe, tint(robe, 0.2), tint(robe, -0.3), tint(robe, -0.55))
  c.polygon([[x - 7, ground - 44], [x + 7, ground - 44], [x + 12, ground], [x - 13, ground]], cloth)
  for (const fx of [-6, 0, 6]) c.line([x + fx * 0.6, ground - 40], [x + fx, ground - 1], 1, solid(cloth.shade), flat)
  // The hem drags in the dust, one foot just showing as it steps forward.
  c.rect(x - 15, ground - 2, x - 11, ground, material('#1a1418'), flat)
  c.ellipse(x, ground - 50, 7.5, 8, cloth)
  c.polygon([[x + 2, ground - 57], [x + 7, ground - 62], [x + 6, ground - 52]], cloth, plain)
  c.ellipse(x - 3, ground - 49, 4, 5, solid('#0a080c'), flat)
  c.line([x - 4, ground - 40], [x - 7, ground - 48], 4, cloth)
}

/** A candle held in front by a mourner: a pale stub, a small flame and a warm glow. */
const heldCandle = (c, x, y) => {
  glow(c, x, y - 4, 18, '#ffc870', 0.35)
  c.rect(x - 1, y - 2, x + 1, y + 4, material('#e8e0c8'), flat)
  c.dots([[x, y - 3], [x, y - 4], [x - 1, y - 3]], '#ffd060')
  c.dots([[x, y - 5]], '#fff4c0')
}

/**
 * A bier carried between two poles, with a shrouded body on it. The dead sits up from the waist,
 * its wrapped head turned to the party and its eyes lit with the lich's cold light.
 */
const bier = (c, front, back, height, eye) => {
  const y = height
  c.line([front - 14, y], [back + 14, y], 2.5, shades('#5a3e24', '#74542e', '#3e2a16'), plain)
  c.rect(front + 6, y - 5, back - 6, y - 2, shades('#6a4a2e', '#866244', '#4c3420', '#32220f'))
  const shroud = shades('#c8c0aa', '#e0d8c2', '#a09880', '#6a6452')
  c.polygon([[front + 30, y - 6], [back - 8, y - 10], [back - 4, y - 5], [front + 24, y - 4]], shroud)
  for (const bx of [front + 40, back - 20]) c.line([bx, y - 9], [bx + 2, y - 4], 1, solid(shroud.shade), flat)
  // The risen half: a wrapped chest leaning back, a cloth-wound head, bindings and two glowing eyes.
  c.polygon([[front + 14, y - 30], [front + 24, y - 32], [front + 34, y - 6], [front + 20, y - 5]], shroud)
  for (let i = 0; i < 4; i++) c.line([front + 15 + i * 2, y - 26 + i * 6], [front + 27 + i * 2, y - 28 + i * 6], 1, solid(shroud.shade), flat)
  c.ellipse(front + 17, y - 37, 7, 7.5, shroud)
  c.line([front + 11, y - 40], [front + 23, y - 36], 1, solid(shroud.shade), flat)
  glow(c, front + 14, y - 37, 16, eye, 0.45)
  c.dots([[front + 12, y - 37], [front + 13, y - 37], [front + 17, y - 37], [front + 18, y - 37]], eye)
  c.dots([[front + 12, y - 38], [front + 17, y - 38]], '#ffffff')
  // A bony hand slipped out of the shroud, gripping the edge of the bier.
  c.line([front + 22, y - 18], [front + 12, y - 8], 2, BONE)
  c.dots([[front + 11, y - 7], [front + 10, y - 6], [front + 12, y - 6]], '#f2ecd8')
}

/** A small chapel on the hill: a dark stone nave, a steeple and one lit window. */
const hillChapel = (c, x, ground) => {
  const stone = solid('#2a2238')
  c.rect(x, ground - 20, x + 40, ground, stone, flat)
  c.polygon([[x - 3, ground - 20], [x + 20, ground - 34], [x + 43, ground - 20]], stone, flat)
  c.rect(x + 30, ground - 50, x + 40, ground - 20, stone, flat)
  c.polygon([[x + 28, ground - 50], [x + 35, ground - 70], [x + 42, ground - 50]], stone, flat)
  c.rect(x + 34, ground - 76, x + 35, ground - 70, stone, flat)
  c.rect(x + 32, ground - 74, x + 37, ground - 73, stone, flat)
  c.rect(x + 14, ground - 14, x + 18, ground - 7, solid('#e8a848'), flat)
  glow(c, x + 16, ground - 11, 10, '#e8a848', 0.3)
}

const procession = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 140, ['#1e1a38', '#3a2e56', '#6a4a6e', '#9a6a78', '#c88a7e'])
  stars(c, 40, 50, 131)
  c.ellipse(300, 30, 9, 9, shades('#e8e0f0', '#fffaff', '#c8c0d8'), flat)
  glow(c, 300, 30, 28, '#c8b8e8', 0.2)
  ridge(c, hills(132, 118, 22, 70), 150, { base: '#3a2e4a', lit: '#463858' })
  hillChapel(c, 286, 106)
  // Crosses and headstones dotting the hill below the chapel.
  for (const [gx, gy] of [[250, 116], [264, 112], [340, 110], [356, 114], [236, 120]]) {
    c.rect(gx, gy - 8, gx + 1, gy, solid('#2a2238'), flat)
    c.rect(gx - 2, gy - 6, gx + 3, gy - 5, solid('#2a2238'), flat)
  }
  ridge(c, hills(133, 140, 10, 40), 160, { base: '#2e2838', lit: '#3a3244' })
  gradient(c, 0, 150, WIDTH - 1, HEIGHT - 1, ['#4a4048', '#40363e', '#362e34', '#2a2428'])
  // The road the procession walks, running across the picture.
  c.polygon([[0, 176], [WIDTH, 168], [WIDTH, 204], [0, 212]], shades('#6a5a58', '#7a6a66', '#564846'), plain)
  specks(c, { x0: 0, y0: 168, x1: WIDTH, y1: 212 }, ['#8a7a74', '#4a3e3c'], 700, 134, (x, y) => y > 176 - x * 0.02 && y < 204 + (WIDTH - x) * 0.02)
  tufts(c, 152, HEIGHT, ['#5a5040', '#3a3428', '#6a5e48'], 180, 135, (x, y) => y > 170 && y < 208)
  // A dead tree over the road, and a crow on it watching.
  const wood = solid('#1e1a22')
  c.line([20, 170], [26, 96], 5, wood, flat)
  for (const [sx, sy, ex, ey] of [[24, 120, 54, 104], [25, 110, 6, 92], [40, 112, 50, 96], [26, 100, 36, 84]]) c.line([sx, sy], [ex, ey], 2, wood, flat)
  c.ellipse(48, 102, 4, 3, solid('#0e0c12'), flat)
  c.ellipse(45, 100, 2.4, 2.4, solid('#0e0c12'), flat)
  c.set(44, 100, '#e2b848')
  // The procession, walking left: a mourner with a candle leading, then the two biers.
  const eye = '#9affd0'
  const robes = ['#2e2a34', '#3a3444', '#2a2630', '#34303e']
  mourner(c, 70, 194, '#26222c')
  heldCandle(c, 60, 156)
  const walkers = [[120, 196], [196, 194], [242, 192], [318, 190]]
  walkers.forEach(([wx, wy], i) => mourner(c, wx, wy, robes[i]))
  bier(c, 112, 204, 146, eye)
  bier(c, 234, 326, 142, eye)
  heldCandle(c, 352, 152)
  mourner(c, 360, 190, '#2e2a34')
  // A pale mist curling along the road round the mourners' feet.
  mist(c, 180, 214, '#8a7a98', 0.35)
}

// ---------------------------------------------------------------------------
// A wreck on the rocks: a broken ship stranded on a reef under a grey sea sky.
// ---------------------------------------------------------------------------

/** The grey sea: bands of colour toward the horizon, whitecaps, and the light breaking through far off. */
const greySea = (c, horizon) => {
  gradient(c, 0, horizon, WIDTH - 1, HEIGHT - 1, ['#5a7078', '#4a6068', '#3e545e', '#344852'])
  for (let i = 0; i < 160; i++) {
    const y = horizon + 2 + Math.floor(noise(i, 1, 141) ** 1.3 * (HEIGHT - horizon))
    const x = Math.floor(noise(i, 2, 141) * WIDTH)
    const size = 2 + ((y - horizon) / (HEIGHT - horizon)) * 10
    c.line([x, y], [x + size, y - 1], 1, solid(noise(i, 3, 141) > 0.5 ? '#c8d4d4' : '#8aa0a4'), flat)
  }
  for (let x = 90; x < 170; x++) if (noise(x, 0, 142) > 0.35) c.set(x, horizon + 1 + Math.floor(noise(x, 1, 142) * 4), '#e8e0c0')
}

/**
 * A reef rock: broken dark stone with tide lines on it, a pale band of dried salt high up, a green
 * band of weed lower down and barnacles, where the water reaches at high tide and half tide.
 */
const tideRock = (c, points, seed) => {
  c.polygon(points, solid('#3a3a40'), flat)
  const ys = points.map((p) => p[1])
  const xs = points.map((p) => p[0])
  const box = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
  const inRock = (x, y) => c.pixels[y]?.[x] === '#3a3a40'
  rockFace(c, box, inRock, { light: '#6a6a72', base: '#4a4a52', dark: '#3e3e46', crack: '#26262c' }, seed)
  const height = box.y1 - box.y0
  const rocky = (x, y) => ['#6a6a72', '#4a4a52', '#3e3e46', '#26262c'].includes(c.pixels[y]?.[x])
  for (let y = Math.floor(box.y0); y <= box.y1; y++) {
    const t = (y - box.y0) / height
    for (let x = Math.floor(box.x0); x <= box.x1; x++) {
      if (!rocky(x, y)) continue
      const wave = smoothNoise(x, seed + 9, 14) * 0.08
      if (t > 0.5 + wave && t < 0.55 + wave) tintPixel(c, x, y, '#d8d4c4', 0.4)
      else if (t > 0.7 + wave) tintPixel(c, x, y, '#3a5a2e', 0.5 + (noise(x, y, seed) > 0.7 ? 0.2 : 0))
      if (t > 0.6 + wave && t < 0.7 + wave && noise(x, y, seed + 5) > 0.8) c.set(x, y, '#c8c4b4')
    }
  }
}

/**
 * The wreck, listing over on the reef: a dark hull with a hole stove in its side showing the
 * ribs, a broken mast leaning away with a torn sail, and rigging hanging slack.
 */
const wreck = (c, x, y) => {
  const hull = shades('#4a3a2e', '#5e4a3a', '#34281e', '#1e1610')
  c.polygon([[x - 90, y - 44], [x + 70, y - 64], [x + 86, y - 56], [x + 60, y - 4], [x - 60, y + 6], [x - 96, y - 30]], hull)
  for (let i = 0; i < 5; i++) c.line([x - 88, y - 38 + i * 9], [x + 74, y - 58 + i * 11], 1, solid('#2a2018'), flat)
  c.line([x - 90, y - 44], [x + 70, y - 64], 3, shades('#6a5444', '#7e6656', '#4a3a2e'), plain)
  // The hole: darkness inside, the broken planks' ends, and the ribs of the ship across it.
  c.polygon([[x - 20, y - 44], [x + 18, y - 52], [x + 30, y - 30], [x + 10, y - 14], [x - 18, y - 18]], solid('#0e0a08'), flat)
  for (const rx of [-12, 0, 12, 22]) c.line([x + rx, y - 48 - rx * 0.2], [x + rx + 3, y - 16 - rx * 0.1], 2, shades('#6a5444', '#7e6656', '#4a3a2e'), plain)
  for (const [px, py] of [[-20, -44], [18, -52], [30, -30], [-18, -18], [10, -14]]) c.polygon([[x + px, y + py], [x + px + 5, y + py - 3], [x + px + 2, y + py + 3]], hull, plain)
  // The stern cabin, tipped over with its windows dark.
  c.polygon([[x + 44, y - 60], [x + 80, y - 66], [x + 84, y - 84], [x + 50, y - 80]], hull)
  for (const wx of [52, 60, 68, 76]) c.rect(x + wx, y - 74 - (wx - 52) * 0.15, x + wx + 3, y - 71 - (wx - 52) * 0.15, solid('#0e0a08'), flat)
  // The mast snapped halfway and leaning, a yard still crossing it, the sail in rags.
  c.line([x - 20, y - 50], [x + 30, y - 150], 4, shades('#5a4634', '#6e5844', '#3e3024'), plain)
  c.line([x + 4, y - 102], [x + 46, y - 118], 3, shades('#5a4634', '#6e5844', '#3e3024'), plain)
  c.polygon([[x + 6, y - 102], [x + 44, y - 116], [x + 40, y - 96], [x + 32, y - 100], [x + 28, y - 84], [x + 20, y - 92], [x + 12, y - 80]], shades('#c8bca4', '#ddd2bc', '#a09680', '#6e6654'))
  c.line([x + 30, y - 150], [x + 80, y - 66], 1, solid('#2a2420'), flat)
  c.line([x + 30, y - 150], [x - 80, y - 46], 1, solid('#2a2420'), flat)
  c.line([x + 46, y - 118], [x + 60, y - 60], 1, solid('#2a2420'), flat)
}

/** White water bursting against a rock: a heap of foam and flying spray. */
const spray = (c, x, y, size) => {
  c.ellipse(x, y, size, size * 0.4, shades('#e8f0f0', '#ffffff', '#b8c8cc'), plain)
  for (let i = 0; i < 14; i++) {
    const a = Math.PI + noise(i, 1, x) * Math.PI
    const r = size * (0.6 + noise(i, 2, x) * 0.8)
    c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, 1.6, 1.4, solid(noise(i, 3, x) > 0.5 ? '#ffffff' : '#c8d8dc'), flat)
  }
}

const shipwreck = (c) => {
  gradient(c, 0, 0, WIDTH - 1, 112, ['#3a4452', '#4e5a68', '#6a7682', '#9a9c9c', '#d0c4a8'])
  for (const [x, y, w] of [[60, 20, 140], [220, 12, 160], [350, 30, 120], [150, 50, 110]]) cloud(c, x, y, w, shades('#4e5a68', '#66727e', '#3a4452'))
  // Light breaking through the clouds low over the horizon.
  glow(c, 130, 108, 70, '#f0e0b0', 0.3)
  greySea(c, 110)
  tideRock(c, [[190, 160], [214, 132], [250, 122], [300, 128], [330, 150], [340, 170]], 148)
  wreck(c, 250, 146)
  // The reef in front of the hull, holding it fast: the ship's bottom is hidden behind these rocks.
  tideRock(c, [[140, 204], [156, 164], [176, 150], [190, 132], [204, 146], [232, 144], [252, 126], [270, 142], [300, 140], [318, 124], [330, 148], [348, 160], [362, 204]], 143)
  spray(c, 154, 176, 14)
  spray(c, 356, 178, 12)
  // The near rocks and a strip of shingle, with driftwood and a split barrel washed up.
  tideRock(c, [[0, 216], [0, 150], [30, 136], [70, 146], [96, 176], [110, 216]], 144)
  c.polygon([[96, 216], [120, 196], [200, 194], [300, 200], [384, 196], [384, 216]], shades('#8a8478', '#a09a8c', '#6a665c'), plain)
  specks(c, { x0: 100, y0: 194, x1: WIDTH, y1: HEIGHT }, ['#a8a294', '#5a564e', '#c8c2b4'], 900, 145, (x, y) => c.pixels[y]?.[x] !== undefined && y > 198)
  for (let x = 110; x < WIDTH; x++) if (noise(x, 2, 146) > 0.25) c.set(x, 195 + Math.round(smoothNoise(x, 147, 12) * 4), '#e8f0f0')
  c.line([210, 208], [262, 202], 4, shades('#9a8e7a', '#b4a88e', '#7a6e5c'), plain)
  c.line([240, 204], [252, 196], 2, shades('#9a8e7a', '#b4a88e', '#7a6e5c'), plain)
  c.ellipse(318, 206, 9, 6, shades('#6a4a2e', '#866244', '#4c3420'))
  c.rect(309, 204, 327, 205, material('#3e424c'), flat)
  // Gulls wheeling over the wreck.
  for (const [gx, gy] of [[200, 52], [214, 44], [320, 70]]) c.dots([[gx - 3, gy - 1], [gx - 2, gy], [gx - 1, gy], [gx, gy + 1], [gx + 1, gy], [gx + 2, gy], [gx + 3, gy - 1]], '#f0f0ea')
}

// ---------------------------------------------------------------------------
// A web-choked hollow: a dark dip in the forest, strung across with webs thick as sailcloth.
// ---------------------------------------------------------------------------

/** An orb web: spokes out from the middle and rings of silk round it, faint where the dots pattern says. */
const orbWeb = (c, cx, cy, r, spokes, color) => {
  const angles = Array.from({ length: spokes }, (_, i) => (i / spokes) * Math.PI * 2 + noise(i, 1, cx) * 0.2)
  for (const a of angles) c.line([cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], 1, solid(color), flat)
  for (let ring = 1; ring <= 6; ring++) {
    const rr = (r * ring) / 6.5
    for (let i = 0; i < spokes; i++) {
      const [a, b] = [angles[i], angles[(i + 1) % spokes] + (i === spokes - 1 ? Math.PI * 2 : 0)]
      c.line([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr], [cx + Math.cos(b) * rr * 0.92, cy + Math.sin(b) * rr * 0.92], 1, solid(color), flat)
    }
  }
}

/** A sheet of thick web between points: the silk pales whatever is behind it, with streaks along its threads. */
const webSheet = (c, points, seed) => {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const inside = (x, y) => {
    let hit = false
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i]
      const [xj, yj] = points[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
    }
    return hit
  }
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      if (!inside(x, y)) continue
      const streak = smoothNoise(x * 0.7 + y * 0.9, seed, 6) > 0.62
      tintPixel(c, x, y, '#c8d0cc', streak ? 0.55 : bayer(x, y) < 0.5 ? 0.38 : 0.28)
    }
  }
}

/** A silk-wrapped bundle hanging on a thread: a pale cocoon with the wrapping wound round it. */
const cocoon = (c, x, top, length, size) => {
  c.line([x, top], [x, top + 12], 1, solid('#a8b0ac'), flat)
  c.ellipse(x, top + 12 + length / 2, size, length / 2, shades('#b8bcb0', '#d4d8cc', '#8a8e84', '#5e625a'))
  for (let i = 1; i < 5; i++) c.line([x - size, top + 12 + (length * i) / 5 - 2], [x + size, top + 12 + (length * i) / 5 + 2], 1, solid('#8a8e84'), flat)
}

const webHollow = (c) => {
  gradient(c, 0, 0, WIDTH - 1, HEIGHT - 1, ['#1e2e26', '#18261e', '#122018', '#0e1812'])
  // Far trunks fading into the gloom, then a pale shaft of light falling into the hollow.
  for (const [tx, w, tone] of [[70, 6, '#1a2a22'], [130, 4, '#1e3026'], [250, 5, '#1a2a22'], [310, 7, '#1e3026']]) c.rect(tx - w, 0, tx + w, 170, solid(tone), flat)
  pineRow(c, 120, 40, 70, 22, shades('#1e3228', '#26402e', '#16261e'), 151)
  gradient(c, 0, 146, WIDTH - 1, HEIGHT - 1, ['#2a3a24', '#22321e', '#1a2818'])
  // The hollow: a bank of earth rising at the back with a black opening under its roots.
  c.ellipse(196, 150, 110, 42, shades('#2e3a26', '#3a4a30', '#222c1c', '#161e12'), plain)
  specks(c, { x0: 86, y0: 108, x1: 306, y1: 190 }, ['#4a5a3a', '#1a2216'], 500, 158, (x, y) => ((x - 196) / 110) ** 2 + ((y - 150) / 42) ** 2 < 1)
  c.ellipse(196, 184, 56, 46, solid('#060a08'), flat)
  // The ground in front of the opening, so it shows as an arch with an uneven lip.
  for (let x = 130; x <= 262; x++) {
    for (let y = 180 + Math.round(smoothNoise(x, 160, 8) * 5); y < HEIGHT; y++) c.set(x, y, (y - 180) / 36 > bayer(x, y) ? '#1a2818' : '#22321e')
  }
  for (const [rx, len] of [[150, 20], [166, 30], [184, 16], [204, 34], [222, 22], [240, 18]]) {
    c.line([rx, 138], [rx + 3, 138 + len], 2, shades('#4a3828', '#5e4a36', '#32261a'), plain)
    c.line([rx + 3, 138 + len], [rx + 1, 142 + len], 1, solid('#32261a'), flat)
  }
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) if (Math.abs(x - 170 - y * 0.35) < 20) tintPixel(c, x, y, '#a8c0a0', bayer(x, y) < 0.5 ? 0.1 : 0.05)
  tufts(c, 180, HEIGHT, ['#3a5230', '#22321c', '#4a6238'], 200, 152)
  // Old bones at the mouth of the hollow.
  c.line([150, 196], [166, 192], 2.4, BONE)
  c.ellipse(170, 192, 3.5, 3, BONE)
  c.dots([[169, 192], [171, 192]], SOCKET)
  c.line([236, 200], [250, 202], 2, BONE)
  // The big trunks either side, and webs thick as sailcloth: across the opening, in the corners, round the branches.
  bark(c, { x0: 0, y0: 0, x1: 50, y1: HEIGHT - 1 }, (x) => x <= 34, () => 0, () => 34, 153)
  bark(c, { x0: 330, y0: 0, x1: WIDTH - 1, y1: HEIGHT - 1 }, (x) => x >= 350, () => 350, () => WIDTH - 1, 154)
  const wood = shades('#3a2e22', '#4a3c2e', '#2a2018')
  c.line([34, 40], [120, 24], 5, wood, plain)
  c.line([350, 52], [270, 30], 5, wood, plain)
  const arch = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (i / 12) * Math.PI
    return [196 + Math.cos(a) * 54, 184 + Math.sin(a) * 44]
  })
  webSheet(c, [...arch, [236, 178], [214, 172], [196, 180], [176, 172], [156, 178]], 155)
  webSheet(c, [[34, 44], [110, 28], [70, 70], [34, 110]], 156)
  webSheet(c, [[350, 56], [280, 34], [320, 90], [350, 130]], 157)
  webSheet(c, [[34, 150], [80, 190], [60, 216], [34, 216]], 159)
  orbWeb(c, 76, 110, 44, 12, '#9aa89e')
  orbWeb(c, 304, 112, 40, 11, '#8e9c92')
  orbWeb(c, 196, 158, 24, 10, '#b8c4bc')
  // Loose threads, and the wrapped bundles hanging from the branches.
  for (const [a, b] of [[[34, 60], [140, 138]], [[350, 76], [252, 138]], [[120, 24], [196, 132]], [[270, 30], [196, 132]]]) c.line(a, b, 1, solid('#7a8a80'), flat)
  cocoon(c, 96, 28, 30, 7)
  cocoon(c, 290, 34, 44, 9)
  cocoon(c, 316, 42, 18, 5)
  cocoon(c, 64, 36, 14, 4)
  vignette(c, '#040806', 0.55)
}

// ---------------------------------------------------------------------------
// The lightning-glass ridge: a storm-struck ridge with crystals fused into the rock, drakes nesting.
// ---------------------------------------------------------------------------

/** A crystal: a six-sided point, its left face lit, right face dark, bright edge down the middle. */
const crystal = (c, x, y, height, width, lean, color) => {
  const tip = [x + lean, y - height]
  c.polygon([[x - width, y], [x - width + lean * 0.8, y - height * 0.75], tip, [x + lean * 0.9, y - height * 0.7], [x, y + 2]], solid(tint(color, 0.35)), flat)
  c.polygon([[x, y + 2], [x + lean * 0.9, y - height * 0.7], tip, [x + width + lean * 0.8, y - height * 0.72], [x + width, y]], solid(tint(color, -0.3)), flat)
  c.line([x, y + 1], [x + lean * 0.9, y - height * 0.7], 1, solid(tint(color, 0.7)), flat)
  c.line([x + lean * 0.9, y - height * 0.7], tip, 1, solid('#ffffff'), flat)
}

/** A cluster of crystals fused into the rock, glowing. */
const crystalCluster = (c, x, y, scale, color) => {
  glow(c, x, y - 10 * scale, 30 * scale, color, 0.35)
  for (const [dx, h, w, lean] of [[-10, 14, 3, -4], [8, 16, 3.5, 5], [0, 26, 4.5, 1], [-4, 18, 3, -2], [13, 10, 2.5, 6]]) crystal(c, x + dx * scale, y, h * scale, w * scale, lean * scale, color)
}

/** A poison drake perched with its wings half open: green scales, a lime belly, yellow eye, a venom drip. */
const drake = (c, x, y, k, s) => {
  const P = placer(x, y, k, s)
  const scales = shades('#4d7c0f', '#6a9a24', '#355a0a', '#1e3606')
  const wing = shades('#65a30d', '#84c030', '#4a7c08', '#2a4a06')
  const belly = shades('#bef264', '#d9f99d', '#9ad040', '#5a7a20')
  // The far wing raised up behind, a membrane between long finger bones.
  c.polygon([P(-2, -14), P(-6, -40), P(-16, -46), P(-26, -34), P(-16, -28), P(-10, -16)], shades(tint('#65a30d', -0.35), tint('#65a30d', -0.2), tint('#65a30d', -0.5)), plain)
  // The tail hanging down over the rock, the body crouched low, the legs gripping the nest.
  c.line(P(-10, -6), P(-22, -2), 4 * k, scales)
  c.line(P(-22, -2), P(-28, 8), 3 * k, scales)
  c.polygon([P(-28, 8), P(-33, 9), P(-29, 13)], scales)
  c.ellipse(...P(-1, -8), 12 * k, 6.5 * k, scales)
  c.polygon([P(-8, -4), P(8, -5), P(10, -2), P(-6, -1)], belly, plain)
  for (const lx of [-6, 5]) {
    c.line(P(lx, -5), P(lx + 2, 0), 3 * k, scales)
    c.dots([P(lx + 4, 0), P(lx + 5, 0)], '#d9f99d')
  }
  // The neck rising in a curve to a long, horned head with an open jaw and a yellow eye.
  c.line(P(8, -10), P(13, -20), 5 * k, scales)
  c.line(P(13, -20), P(14, -28), 4.5 * k, scales)
  c.polygon([P(8, -30), P(14, -33), P(19, -31), P(27, -29), P(27, -27), P(18, -26), P(11, -26)], scales)
  c.polygon([P(18, -26), P(27, -26), P(25, -23), P(17, -24)], belly)
  for (const [hx, hy] of [[9, -31], [11, -32.5]]) c.line(P(hx, hy), P(hx - 7, hy - 5), 1.2 * k, solid('#d9f99d'), flat)
  c.dots([P(16, -30), P(17, -30)], '#facc15')
  c.dots([P(26, -22), P(26, -21), P(26, -20)], '#a3e635')
  // The near wing half spread in front, its finger bones in a darker green.
  c.polygon([P(2, -12), P(4, -34), P(-4, -48), P(-14, -42), P(-20, -30), P(-10, -22), P(-4, -12)], wing)
  for (const [tx, ty] of [[-4, -48], [-14, -42], [-20, -30]]) c.line(P(3, -13), P(tx, ty), 1, solid('#355a0a'), flat)
}

const lightningRidge = (c) => {
  gradient(c, 0, 0, WIDTH - 1, HEIGHT - 1, ['#0c0a1e', '#181436', '#26204c', '#34285a'])
  for (const [x, y, w] of [[40, 20, 120], [170, 10, 140], [320, 24, 130], [100, 50, 90], [260, 56, 100]]) cloud(c, x, y, w, shades('#2a2450', '#3e3670', '#1c1838'))
  lightning(c, [[250, 0], [238, 24], [256, 44], [240, 66], [252, 84], [236, 100]])
  lightning(c, [[256, 44], [282, 54], [278, 70]])
  peak(c, 60, 92, 80, 170, '#2a2650', '#1a1838')
  peak(c, 150, 116, 60, 170, '#2a2650', '#1a1838')
  ridge(c, hills(165, 150, 20, 50), HEIGHT - 1, { base: '#1e1a38', lit: '#262246' })
  // The ridge: broken rock climbing to a crest where the bolt comes down.
  const crest = (x) => 100 + Math.abs(x - 236) * 0.36 + smoothNoise(x, 161, 10) * 10
  rockFace(c, { x0: 0, y0: 96, x1: WIDTH - 1, y1: HEIGHT - 1 }, (x, y) => y >= crest(x), { light: '#4a4670', base: '#34304e', dark: '#2c2844', crack: '#1a1830' }, 162)
  // The rock lit blue around the strike, and black glass where lightning has struck before.
  glow(c, 236, 104, 60, '#9aa8ff', 0.4)
  c.ellipse(236, 106, 14, 4, shades('#e8ecff', '#ffffff', '#b8c0ff'), flat)
  for (const [gx, gy, w] of [[150, 160, 18], [300, 176, 14], [90, 190, 16]]) {
    c.ellipse(gx, gy, w, 3, solid('#14122a'), flat)
    c.line([gx - w * 0.6, gy - 1], [gx + w * 0.2, gy - 1], 1, solid('#6a72c8'), flat)
  }
  // Glowing veins running through the rock to the crystals.
  for (const vein of [[[236, 108], [210, 130], [180, 150], [160, 152]], [[236, 108], [262, 136], [300, 168]], [[180, 150], [130, 176], [100, 184]]]) {
    for (let i = 0; i < vein.length - 1; i++) c.line(vein[i], vein[i + 1], 1, solid('#8ae0ff'), flat)
  }
  crystalCluster(c, 160, 156, 1.2, '#7ac8ff')
  crystalCluster(c, 300, 172, 1, '#a88aff')
  crystalCluster(c, 100, 190, 1.4, '#7ac8ff')
  crystalCluster(c, 214, 128, 0.7, '#a88aff')
  crystalCluster(c, 350, 204, 0.9, '#7ac8ff')
  // The drakes nesting on a crag to the right: a spire of rock with a nest of sticks on top.
  const spire = [[318, 214], [326, 150], [334, 120], [348, 112], [364, 118], [372, 150], [380, 214]]
  c.polygon(spire, solid('#34304e'), flat)
  rockFace(c, { x0: 318, y0: 110, x1: 380, y1: 215 }, (x, y) => c.pixels[y]?.[x] === '#34304e', { light: '#4a4670', base: '#34304e', dark: '#2c2844', crack: '#1a1830' }, 163)
  for (let i = 0; i < 7; i++) c.line([332 + i * 5, 116 + (i % 2) * 2], [340 + i * 4, 112 - (i % 3)], 1.5, solid(i % 2 ? '#5a4a3a' : '#3e3228'), flat)
  drake(c, 342, 112, 1.1, -1)
  drake(c, 366, 116, 0.85, -1)
  rain(c, 380, -0.4, ['#5a68b8', '#7a88d8', '#4a5898'], 164)
}

// ---------------------------------------------------------------------------
// The scenes in this group.
// ---------------------------------------------------------------------------

const SCENE_LIST = {
  wild_honey: wildHoney,
  swollen_ford: swollenFord,
  mapmaker,
  roadside_dice: roadsideDice,
  fever_camp: feverCamp,
  bone_fishers: boneFishers,
  procession,
  shipwreck,
  web_hollow: webHollow,
  lightning_ridge: lightningRidge,
}

/** Every scene in this group: the image name (as in events.json) and the function that draws it. */
export const SCENES = Object.fromEntries(Object.entries(SCENE_LIST).map(([image, draw]) => [image, wholePixels(draw)]))
