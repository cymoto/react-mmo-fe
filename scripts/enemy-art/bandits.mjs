/**
 * Bandits: one shared human body (a masked face, a tunic, boots), and each
 * kind's own hood, hat or armor on top.
 */
import { material, SHADOW, tint } from '../pixel-canvas.mjs'
import { IRON, DARK_IRON, GOLD, SHINE } from './shared.mjs'

const SKIN = material('#d9a47a')
const LEATHER = material('#7a4a2c')

/** A bandit's body: a head with a dark cloth mask over the mouth, a tunic with a belt, legs and boots. */
const banditBody = (canvas, tunicColor) => {
  const tunic = material(tunicColor)
  for (const x of [15, 21]) canvas.line([x, 27], [x + (x < 18 ? -1 : 1), 33], 3, material('#3b3328'))
  canvas.rect(11, 33, 16, 35, LEATHER)
  canvas.rect(20, 33, 25, 35, LEATHER)
  canvas.polygon([[12, 15], [24, 15], [26, 28], [10, 28]], tunic)
  canvas.rect(11, 23, 25, 24, LEATHER, { edge: false })
  canvas.dots([[18, 23]], GOLD.base)
  canvas.line([12, 16], [8, 25], 3, tunic)
  canvas.line([24, 16], [28, 25], 3, tunic)
  for (const x of [8, 28]) canvas.ellipse(x, 26, 1.5, 1.5, SKIN, { edge: false })
  canvas.ellipse(18, 9, 5.5, 6, SKIN)
  // The mask: a dark cloth over the nose and mouth, so only the eyes show.
  canvas.rect(12, 10, 24, 14, material('#2b2b3b'))
  canvas.dots([[16, 8], [20, 8]], SHADOW)
}

/** A plain bandit with a brown hood, then what makes each kind different. */
const bandit = (tunicColor, headgear) => {
  return (canvas) => {
    banditBody(canvas, tunicColor)
    headgear(canvas)
  }
}

/** A hood pulled up over the head. */
const banditHood = (color) => {
  return (canvas) => {
    const hood = material(color)
    canvas.polygon([[12, 9], [13, 3], [18, 1], [23, 3], [24, 9], [22, 6], [18, 4], [14, 6]], hood)
    canvas.dots([[15, 3]], tint(hood.base, 0.4))
  }
}

/** A floppy wide-brimmed hat, for the musketeer. */
const slouchHat = (canvas) => {
  const felt = material('#4a3b2a')
  canvas.ellipse(18, 4, 5, 3, felt)
  canvas.rect(9, 5, 27, 6, felt)
  canvas.rect(13, 4, 23, 4, material('#a83232'), { edge: false })
}

/** An iron cap and a chain mail shirt over the tunic, for the brute. */
const bruteMail = (canvas) => {
  canvas.polygon([[12, 15], [24, 15], [25, 23], [11, 23]], IRON)
  for (let y = 17; y <= 21; y += 2) for (let x = 13; x <= 23; x += 2) canvas.dots([[x, y]], DARK_IRON.base)
  canvas.ellipse(18, 4.5, 6, 3.5, DARK_IRON)
  canvas.dots([[15, 3]], SHINE)
}

/** A bandana tied over the head, its tails hanging behind, for the pirates on deck. */
const pirateBandana = (color) => {
  return (canvas) => {
    const cloth = material(color)
    canvas.ellipse(18, 5, 6, 3.5, cloth)
    canvas.line([12, 5], [9, 9], 2, cloth)
  }
}

/** Blue stripes across a deckhand's white shirt. */
const shirtStripes = (canvas) => {
  for (const y of [17, 20, 26]) canvas.rect(12, y, 24, y, material('#2f4f86'), { edge: false })
}

/** Every bandit's picture, by enemy kind. The pirates on deck (boarding battles) are drawn the same way. */
export const BANDIT_PICTURES = {
  bandit: bandit('#6b5a3a', banditHood('#5a4632')),
  bandit_archer: bandit('#4a5e34', banditHood('#3f6a32')),
  bandit_brute: bandit('#5a3a3a', bruteMail),
  bandit_musketeer: bandit('#3a4a5e', slouchHat),
  // A pirate deckhand: a blue and white striped shirt and a black bandana.
  pirate_deckhand: bandit('#e8e2d2', (canvas) => {
    shirtStripes(canvas)
    pirateBandana('#26262e')(canvas)
  }),
  // A pirate rifleman: a crimson gunner's coat and a navy bandana.
  pirate_rifleman: bandit('#8e2430', pirateBandana('#24345a')),
}
