/**
 * The Lich of Ehramast: a tall skeleton sorcerer king in a dark, tattered
 * robe with tarnished gold trim, a spiked iron crown, and cold green fire in
 * its eye sockets. Its phylactery, a green gem in a gold setting that holds
 * its soul, hangs on its chest and glows. It stands a little taller than a
 * plain skeleton, like the boss.
 * Its attack is a spell with no staff: it raises a bony hand, a dark green
 * orb gathers in its palm, then flies off toward the hero.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material } from '../frame.mjs'
import { BONE, boneHand, DARK_BONE, drawSkull } from './parts/undead-bones.mjs'

export const id = 'lich'

/**
 * Its own poses: bob, the front hand (the casting hand), the back hand,
 * glow: how bright the phylactery is (0 dim, 1 bright, it pulses), and
 * orb: 0 none, 1 gathering in the palm, 2 full, 'cast' (it flies off).
 * The robe hides its legs, so there are no feet.
 */
const IDLE = [0, 0, 1, 1].map((bob, i) => ({ bob, front: [31, 32 + bob], back: [18, 32 + bob], glow: i % 2, orb: 0 }))

const ATTACK = [
  { bob: 0, front: [33, 26], back: [18, 31], glow: 1, orb: 1 },
  { bob: 0, front: [35, 21], back: [17, 30], glow: 1, orb: 2 },
  { bob: 1, front: [37, 23], back: [17, 31], glow: 1, orb: 'cast' },
  { bob: 1, front: [34, 27], back: [18, 32], glow: 0, orb: 0 },
]

export const rows = { idle: IDLE, attack: ATTACK }

const ROBE = material('#26323f')
const ROBE_DARK = material('#18212b')
// The sleeves are a shade lighter than the robe, so the arms stand out against it.
const SLEEVE = material('#3a4a5c')
const BACK_SLEEVE = material('#2c3a49')
const TRIM = material('#b08a3a')
const CROWN = material('#6b6f7a')
const GEM = material('#4ade80')
const GLOW = material('#16a34a')
const PALE_GLOW = material('#bbf7d0')
const EYE_FIRE = '#86efac'
const SPARK = '#bbf7d0'

export const draw = (canvas, pose) => {
  const j = lichJoints(pose)
  drawSleeve(canvas, j.backShoulder, pose.back, BACK_SLEEVE, DARK_BONE)
  drawRobe(canvas, pose.bob)
  drawCollar(canvas, j.head)
  drawSkull(canvas, j.head, EYE_FIRE)
  drawCrown(canvas, j.head)
  drawPhylactery(canvas, pose.bob, pose.glow)
  drawSleeve(canvas, j.frontShoulder, pose.front, SLEEVE, BONE)
  drawOrb(canvas, pose.front, pose.orb)
}

/** Its head and shoulders: a little higher than a plain skeleton's, so it stands tall. */
const lichJoints = (pose) => {
  const b = pose.bob
  return { head: [24, 12 + b], frontShoulder: [28, 23 + b], backShoulder: [19, 23 + b] }
}

/** The long robe: wide and tattered at the hem, with a gold stripe down the front and dark folds. */
const drawRobe = (canvas, bob) => {
  const hem = [[34, 44], [32, 47], [29, 45], [26, 47], [23, 45], [20, 47], [17, 45], [14, 47]]
  canvas.polygon([[18, 20 + bob], [30, 20 + bob], [34, 44], ...hem, [14, 44]], ROBE)
  canvas.line([21, 30 + bob], [18, 44], 1, ROBE_DARK, { edge: false })
  canvas.line([28, 30 + bob], [31, 44], 1, ROBE_DARK, { edge: false })
  canvas.rect(24, 22 + bob, 25, 44, TRIM, { edge: false })
}

/** A high stiff collar standing up behind the skull. */
const drawCollar = (canvas, [hx, hy]) => {
  canvas.polygon([[hx - 10, hy + 10], [hx - 10, hy - 2], [hx - 6, hy + 6], [hx + 6, hy + 6], [hx + 10, hy - 2], [hx + 10, hy + 10]], ROBE_DARK)
}

/** A spiked iron crown, dull with age, with a green gem in front. */
const drawCrown = (canvas, [x, y]) => {
  const top = y - 7
  canvas.polygon([[x - 8, top + 3], [x - 8, top - 3], [x - 5, top], [x - 3, top - 6], [x, top - 1], [x + 3, top - 6], [x + 5, top], [x + 8, top - 3], [x + 8, top + 3]], CROWN)
  canvas.rect(x - 8, top + 2, x + 8, top + 3, TRIM, { edge: false })
  canvas.dots([[x + 3, top + 1]], GEM.light)
}

/** The phylactery on its chest: a green gem in a gold setting, with a glow round it that pulses. */
const drawPhylactery = (canvas, bob, glow) => {
  const [x, y] = [25, 27 + bob]
  if (glow) canvas.ellipse(x, y, 4.5, 4.5, GLOW, { edge: false, flat: true })
  canvas.ellipse(x, y, 2.6, 3, TRIM)
  canvas.ellipse(x, y, 1.6, 2, GEM, { edge: false })
  canvas.dots([[x - 1, y - 1]], PALE_GLOW.base)
}

/** A wide sleeve from the shoulder to the wrist, with a bony hand poking out. */
const drawSleeve = (canvas, shoulder, hand, cloth, bone) => {
  canvas.line(shoulder, hand, 4.5, cloth)
  boneHand(canvas, hand, bone)
}

/** The spell: a dark green orb gathering in the casting hand, growing, then flying off with a trail of sparks. */
const drawOrb = (canvas, [hx, hy], orb) => {
  const x = Math.round(hx) + 2
  const y = Math.round(hy) - 3
  if (orb === 1) {
    canvas.ellipse(x, y, 2.2, 2.2, GLOW, { edge: false, flat: true })
    canvas.dots([[x - 3, y - 3], [x + 3, y - 2]], SPARK)
  }
  if (orb === 2) {
    canvas.ellipse(x, y, 3.5, 3.5, GLOW, { edge: false, flat: true })
    canvas.ellipse(x, y, 1.6, 1.6, PALE_GLOW, { edge: false, flat: true })
    canvas.dots([[x - 5, y - 4], [x + 5, y - 5], [x + 5, y + 3]], SPARK)
  }
  if (orb === 'cast') {
    const flying = [44, y + 1]
    for (let tx = x + 2; tx < flying[0] - 3; tx += 2) canvas.dots([[tx, y + ((tx >> 1) % 2)]], SPARK)
    canvas.ellipse(flying[0], flying[1], 3, 3, GLOW, { edge: false, flat: true })
    canvas.ellipse(flying[0], flying[1], 1.5, 1.5, PALE_GLOW, { edge: false, flat: true })
  }
}
