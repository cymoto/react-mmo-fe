/**
 * What every enemy picture shares: the picture's size, the common colours
 * (bone, iron, gold, wood, shadow) and the glowing eyes many of them have.
 */
import { material, SHADOW } from '../pixel-canvas.mjs'

/** Every enemy picture is SIZE x SIZE pixels. */
export const SIZE = 36

export const BONE = material('#ece6d2')
export const IRON = material('#8a92a4')
export const DARK_IRON = material('#5a6070')
export const GOLD = material('#e2b848')
export const WOOD = material('#9a6034')
export const DARK = { base: SHADOW, light: SHADOW, shade: SHADOW, edge: SHADOW }
export const SHINE = '#ffffff'

/** Two glowing eyes in a dark face or skull, like a little ember in each. */
export const glowingEyes = (canvas, cx, y, gap, color) => {
  for (const side of [-1, 1]) {
    const x = Math.round(cx + side * gap) - (side < 0 ? 1 : 0)
    canvas.rect(x, y, x + 1, y + 1, DARK, { edge: false })
    canvas.dots([[x + (side < 0 ? 1 : 0), y]], color)
  }
}
