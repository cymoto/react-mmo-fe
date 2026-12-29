/**
 * The pieces the screen backgrounds share: the scene's size, walls, floors and
 * props (banners, torches, bookshelves, barrels), and a helper to shade a colour.
 * The scenes that use them are in scenes.mjs; draw-screen-backgrounds.mjs writes the files.
 */
import { material } from '../pixel-canvas.mjs'

/** Every scene is WIDTH x HEIGHT pixels (16:9). */
export const WIDTH = 96
export const HEIGHT = 54
/** Where the wall meets the floor in the indoor scenes. */
export const FLOOR_Y = 40

/** Drawing options: `flat` is one colour with no shading or outline, `plain` is shaded but with no outline. */
export const flat = { edge: false, flat: true }
export const plain = { edge: false }

/** A wall of stone blocks, each row offset from the one above like real brickwork. */
export const stoneWall = (c, color = '#5a6070') => {
  c.rect(0, 0, WIDTH - 1, FLOOR_Y - 1, material(color), flat)
  const joint = material(shade(color, -0.25))
  for (let y = 0; y < FLOOR_Y; y += 6) {
    c.rect(0, y, WIDTH - 1, y, joint, flat)
    const offset = (y / 6) % 2 === 0 ? 0 : 6
    for (let x = offset; x < WIDTH; x += 12) c.rect(x, y, x, y + 5, joint, flat)
  }
}

/** A wall of wooden planks, standing up side by side. */
export const plankWall = (c, color = '#6a4024') => {
  c.rect(0, 0, WIDTH - 1, FLOOR_Y - 1, material(color), flat)
  for (let x = 0; x < WIDTH; x += 8) c.rect(x, 0, x, FLOOR_Y - 1, material(shade(color, -0.3)), flat)
}

/** A floor of boards running across. */
export const woodFloor = (c, color = '#4a2e1a') => {
  c.rect(0, FLOOR_Y, WIDTH - 1, HEIGHT - 1, material(color), flat)
  for (let y = FLOOR_Y + 3; y < HEIGHT; y += 4) c.rect(0, y, WIDTH - 1, y, material(shade(color, -0.3)), flat)
}

/** A floor of square stone tiles. */
export const stoneFloor = (c, color = '#3e4350') => {
  c.rect(0, FLOOR_Y, WIDTH - 1, HEIGHT - 1, material(color), flat)
  const joint = material(shade(color, -0.3))
  for (let y = FLOOR_Y + 4; y < HEIGHT; y += 5) c.rect(0, y, WIDTH - 1, y, joint, flat)
  for (let x = 0; x < WIDTH; x += 10) c.rect(x, FLOOR_Y, x, HEIGHT - 1, joint, flat)
}

/** A banner hanging from the top of the wall, with a pointed bottom. */
export const banner = (c, x, color) => {
  c.rect(x - 1, 2, x + 8, 2, material('#6a4024'), flat)
  c.polygon([[x, 3], [x + 8, 3], [x + 8, 17], [x + 4, 21], [x, 17]], material(color))
  c.rect(x + 3, 7, x + 4, 12, material('#e2b848'), flat)
}

/** A small wall torch: a bracket and a flickering flame with a glow around it. */
export const torch = (c, x, y) => {
  c.ellipse(x, y - 2, 5, 5, material('#5a4a3a'), flat)
  c.rect(x, y, x, y + 4, material('#3a2a1a'), flat)
  c.ellipse(x, y - 2, 1.5, 2.5, material('#f59e0b'), flat)
  c.dots([[x, y - 2]], '#fde68a')
}

/** A bookshelf full of books in many colours. */
export const bookshelf = (c, x0, y0, x1, y1) => {
  c.rect(x0, y0, x1, y1, material('#5a3a20'), flat)
  const colors = ['#b8483a', '#3a6fd0', '#4f9a3e', '#e2b848', '#7c3aed', '#c8743a']
  for (let shelf = y0 + 2; shelf + 6 <= y1; shelf += 8) {
    for (let x = x0 + 1, i = shelf; x < x1; x += 2, i++) c.rect(x, shelf, x, shelf + 5, material(colors[i % colors.length]), flat)
    c.rect(x0, shelf + 6, x1, shelf + 6, material('#3a2410'), flat)
  }
}

/** A barrel lying on its side or standing: here standing, with two iron hoops. */
export const barrel = (c, x, y) => {
  c.ellipse(x, y, 5, 6, material('#8a5a2b'))
  for (const dy of [-3, 3]) c.rect(x - 5, y + dy, x + 5, y + dy, material('#4a505e'), flat)
}

/** A colour a little lighter (amount > 0) or darker (amount < 0). */
export const shade = (hex, amount) => {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const moved = channels.map((v) => Math.max(0, Math.min(255, Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount)))))
  return `#${moved.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
