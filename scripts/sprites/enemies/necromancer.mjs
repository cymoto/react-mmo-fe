/**
 * A necromancer: a skeleton in a deep purple hooded robe with a skull pendant,
 * holding a dark skull-topped staff (the colours of public/art/enemies/necromancer.svg
 * and public/art/enemy-weapons/skull-staff.svg; green eyes, like the still picture).
 * Its attack is a spell: a purple glow gathers round the staff's skull,
 * grows, shoots off as a bolt, then fades.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { joints, material, unit } from '../frame.mjs'
import { BONE, boneHand, DARK_BONE, drawSkull } from './parts/undead-bones.mjs'

export const id = 'necromancer'

/**
 * Its own poses: bob, the front hand (holding the staff), the back hand,
 * staffAim (which way the staff points up from the hand) and
 * glow: 0 none, 1 gathering, 2 full, 'bolt' (the spell flies), 'fade'.
 * The robe hides its legs, so there are no feet.
 */
const IDLE = [0, 0, 1, 1].map((bob) => ({ bob, front: [31, 31 + bob], back: [20, 32 + bob], staffAim: [0.05, -1], glow: 0 }))

const ATTACK = [
  { bob: 0, front: [31, 29], back: [22, 30], staffAim: [0.1, -1], glow: 1 },
  { bob: 0, front: [33, 24], back: [24, 27], staffAim: [0.3, -1], glow: 2 },
  { bob: 1, front: [31, 25], back: [25, 28], staffAim: [0.5, -0.87], glow: 'bolt' },
  { bob: 1, front: [33, 26], back: [23, 30], staffAim: [0.4, -1], glow: 'fade' },
]

export const rows = { idle: IDLE, attack: ATTACK }

const ROBE = material('#4c1d95')
const ROBE_DARK = material('#3b1577')
const SHAFT = material('#3a2a3a')
const GREEN_EYES = '#4ade80'
const PURPLE = material('#a855f7')
const PALE_PURPLE = material('#e9d5ff')
const SPARK = '#d8b4fe'

// The staff runs from 10 pixels below the hand to 9 above it; its skull sits on top.
const STAFF_BELOW_HAND = 10
const STAFF_ABOVE_HAND = 9

export const draw = (canvas, pose) => {
  const j = joints(pose)
  drawSleeve(canvas, j.backShoulder, pose.back, ROBE_DARK)
  drawRobe(canvas, pose.bob)
  drawHood(canvas, j.head)
  drawSkull(canvas, j.head, GREEN_EYES)
  drawHoodRim(canvas, j.head)
  drawPendant(canvas, pose.bob)
  drawSleeve(canvas, j.frontShoulder, pose.front, ROBE)
  const top = drawStaff(canvas, pose)
  boneHand(canvas, pose.front)
  drawGlow(canvas, top, pose.glow)
}

/** The robe: wide at the hem, which drags on the ground, with two dark folds. */
const drawRobe = (canvas, bob) => {
  canvas.polygon([[19, 21 + bob], [29, 21 + bob], [33, 46], [15, 46]], ROBE)
  canvas.line([21, 30 + bob], [19, 45], 1, ROBE_DARK, { edge: false })
  canvas.line([27, 30 + bob], [29, 45], 1, ROBE_DARK, { edge: false })
}

/** A wide sleeve from the shoulder to the wrist, with a bony hand poking out. */
const drawSleeve = (canvas, shoulder, hand, cloth) => {
  canvas.line(shoulder, hand, 4.5, cloth)
  boneHand(canvas, hand, cloth === ROBE ? BONE : DARK_BONE)
}

/** The back of the hood, a bit bigger than the skull, so the skull sits inside it. */
const drawHood = (canvas, [hx, hy]) => {
  canvas.ellipse(hx - 1, hy - 1, 10, 9.5, ROBE)
}

/** The hood's front edge, drawn over the top and back of the skull so only the face shows. */
const drawHoodRim = (canvas, [hx, hy]) => {
  canvas.polygon([[hx - 10, hy + 6], [hx - 10, hy - 3], [hx - 5, hy - 10], [hx + 3, hy - 10], [hx + 9, hy - 5], [hx + 5, hy - 5], [hx - 2, hy - 5], [hx - 4, hy + 1], [hx - 3, hy + 7]], ROBE)
}

/** A small bone skull hanging on its chest. */
const drawPendant = (canvas, bob) => {
  canvas.ellipse(25, 27 + bob, 2.5, 2.2, BONE, { edge: false })
  canvas.dots([[24, 27 + bob], [26, 27 + bob]], '#1b1f2a')
}

/** The dark staff with a little skull on top. Gives back where the top skull is, for the glow. */
const drawStaff = (canvas, pose) => {
  const [dx, dy] = unit(pose.staffAim)
  const [hx, hy] = pose.front
  const butt = [hx - dx * STAFF_BELOW_HAND, hy - dy * STAFF_BELOW_HAND]
  const top = [hx + dx * STAFF_ABOVE_HAND, hy + dy * STAFF_ABOVE_HAND]
  if (pose.glow === 2) drawHalo(canvas, top, 6, PURPLE)
  if (pose.glow === 1) drawHalo(canvas, top, 4.5, material('#7e22ce'))
  canvas.line(butt, top, 2, SHAFT)
  canvas.ellipse(top[0], top[1] - 1, 2.6, 2.4, BONE)
  canvas.dots([[Math.round(top[0]) + 1, Math.round(top[1]) - 1]], GREEN_EYES)
  return top
}

/** A soft round glow behind the staff's skull. */
const drawHalo = (canvas, [x, y], radius, mat) => {
  canvas.ellipse(x, y - 1, radius, radius, mat, { edge: false, flat: true })
}

/** Sparks around the staff while the spell gathers, the bolt itself, or the last sparks fading. */
const drawGlow = (canvas, [x, y], glow) => {
  const tx = Math.round(x)
  const ty = Math.round(y)
  if (glow === 1) canvas.dots([[tx - 4, ty - 4], [tx + 4, ty - 2]], SPARK)
  if (glow === 2) canvas.dots([[tx - 6, ty - 5], [tx + 6, ty - 6], [tx + 7, ty + 2], [tx - 5, ty + 4]], SPARK)
  if (glow === 'bolt') drawBolt(canvas, [tx, ty])
  if (glow === 'fade') canvas.dots([[tx + 3, ty - 5], [tx + 7, ty - 2], [tx - 3, ty - 6]], SPARK)
}

/** The spell let loose: a bright purple orb near the edge of the frame, with a trail back to the staff. */
const drawBolt = (canvas, [x, y]) => {
  const orb = [44, y + 1]
  for (let tx = x + 3; tx < orb[0] - 2; tx += 2) canvas.dots([[tx, y + ((tx >> 1) % 2)]], SPARK)
  canvas.ellipse(orb[0], orb[1], 3, 3, PURPLE, { edge: false, flat: true })
  canvas.ellipse(orb[0], orb[1], 1.6, 1.6, PALE_PURPLE, { edge: false, flat: true })
}
