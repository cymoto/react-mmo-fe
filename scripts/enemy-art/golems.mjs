/**
 * Golems (golem, golem_guardian, golem_gunner): chunky grey-brown rock golems.
 * A blocky boulder body on short thick legs, huge stone fists, a small head
 * sunk between the shoulders, mossy patches, and orange cracks and eyes
 * glowing from inside. Their weapons are drawn beside them on the grid.
 */
import { material } from '../pixel-canvas.mjs'
import { GOLD, glowingEyes } from './shared.mjs'

const ROCK = material('#8f8574')
const DARK_ROCK = material('#62584b')
const GOLEM_MOSS = material('#5f8a3a')
const GOLEM_GLOW = '#fbbf24'

/** Short glowing cracks in the rock: each is a list of pixels lit orange. */
const golemCracks = (canvas, cracks) => {
  for (const crack of cracks) canvas.dots(crack, GOLEM_GLOW)
}

/** The rock body every golem shares: legs, a big chest, shoulder boulders, arms and fists. */
const golemBody = (canvas) => {
  for (const x of [10, 21]) canvas.rect(x, 28, x + 5, 35, DARK_ROCK)
  canvas.polygon([[8, 14], [28, 14], [30, 22], [26, 30], [10, 30], [6, 22]], ROCK)
  canvas.polygon([[18, 22], [30, 22], [26, 30], [18, 30]], DARK_ROCK, { edge: false })
  for (const x of [6, 30]) canvas.ellipse(x, 15, 4.5, 4, ROCK)
  for (const x of [4, 32]) {
    canvas.rect(x - 2, 17, x + 2, 24, DARK_ROCK)
    canvas.ellipse(x, 27, 3.5, 3.5, ROCK)
  }
  canvas.ellipse(11, 16, 3, 1.5, GOLEM_MOSS, { edge: false })
  canvas.ellipse(29, 12, 2.5, 1.5, GOLEM_MOSS, { edge: false })
  canvas.dots([[12, 33], [13, 33]], GOLEM_MOSS.base)
  golemCracks(canvas, [[[15, 18], [16, 19], [16, 20], [17, 21]], [[22, 24], [23, 25], [22, 26]], [[31, 21], [32, 22]]])
}

/** A small square head sunk between the shoulders, with a heavy brow and two glowing eyes. */
const golemHead = (canvas) => {
  canvas.rect(13, 5, 23, 13, ROCK)
  canvas.rect(13, 5, 23, 6, DARK_ROCK, { edge: false })
  glowingEyes(canvas, 18, 8, 2.5, GOLEM_GLOW)
  canvas.dots([[17, 11], [18, 11], [19, 11]], DARK_ROCK.shade)
  canvas.dots([[14, 4], [15, 4], [16, 4]], GOLEM_MOSS.base)
}

/** A plain golem, then what makes each kind different. */
const golem = (extras = () => {}) => {
  return (canvas) => {
    golemBody(canvas)
    golemHead(canvas)
    extras(canvas)
  }
}

/** A stone slab strapped over the guardian's chest and a squared stone helm. */
const golemGuardianGear = (canvas) => {
  canvas.polygon([[10, 16], [26, 16], [25, 27], [11, 27]], DARK_ROCK)
  for (const [a, b] of [[[18, 18], [18, 25]], [[15, 21], [21, 21]]]) canvas.line(a, b, 1, material(GOLEM_GLOW), { edge: false })
  canvas.rect(12, 3, 24, 6, DARK_ROCK)
  canvas.dots([[14, 2], [15, 2]], GOLEM_MOSS.base)
}

/** A leather bandolier with powder flasks across the gunner's chest. */
const golemGunnerGear = (canvas) => {
  const strap = material('#7a4a2c')
  canvas.line([9, 15], [25, 29], 1.6, strap, { edge: false })
  for (const [x, y] of [[13, 19], [17, 22], [21, 26]]) canvas.dots([[x, y]], GOLD.base)
  canvas.rect(25, 24, 27, 27, material('#4a3a2a'))
}

/** Every golem's picture, by enemy kind. */
export const GOLEM_PICTURES = {
  golem: golem(),
  golem_guardian: golem(golemGuardianGear),
  golem_gunner: golem(golemGunnerGear),
}
