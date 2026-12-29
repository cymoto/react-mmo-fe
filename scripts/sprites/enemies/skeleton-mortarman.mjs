/**
 * A skeleton mortarman: a skeleton in a dented iron kettle hat, with a
 * leather strap across its ribs, carrying a short, fat iron hand mortar
 * (the same look as the hero's mortar, scripts/sprites/weapons/mortar.mjs).
 * Its attack: tilt the mortar up and forward (a mortar lobs its shot high),
 * brace, fire with an orange flash as the tube kicks back a pixel, then a
 * puff of grey smoke rolls up out of the muzzle. Its feet never move,
 * because a mortarman can't walk and shoot in the same turn.
 *
 * Like every enemy file: `id`, `rows` (idle, attack) and `draw(canvas, pose, row)`,
 * drawn facing right (the sheet is mirrored to face left).
 */
import { material, tint } from '../frame.mjs'
import { drawHandMortar, drawMortarSmoke, drawMuzzleFlash, gripOn, kickedBack } from './parts/hand-mortar.mjs'
import { boneHand, drawSkeleton } from './parts/undead-bones.mjs'

export const id = 'skeleton_mortarman'

/** Feet planted a little apart, the same in every frame. */
const STANCE = [[28, 45], [19, 45]]

/** Up and forward, the way the tube points while shooting. */
const LOB = [0.72, -0.7]

/** Puts the back hand under the rounded back end of the tube and the front hand under its middle. */
const withHandsOnMortar = (pose) => {
  return { ...pose, back: gripOn(pose.mortar, -6, 0), front: gripOn(pose.mortar, 1.5) }
}

/**
 * Its own poses. Besides the usual fields (see POSES in frame.mjs), each has
 * - mortar: where the tube's middle is and which way it points (see parts/hand-mortar.mjs),
 * - shot: 'flash' in the frame it fires, 'smoke' just after, or nothing.
 * The hands are worked out from the mortar (see withHandsOnMortar), so they always hold it.
 */
const IDLE = [0, 0, 1, 1].map((bob) => withHandsOnMortar({ bob, feet: STANCE, mortar: { middle: [34, 32 + bob], aim: [0.3, -1] } }))

const ATTACK = [
  // Tilting the mortar up and forward.
  withHandsOnMortar({ bob: 0, feet: STANCE, mortar: { middle: [32, 28], aim: [0.55, -0.85] } }),
  // Braced: knees bent a little, the tube held still at its lobbing angle.
  withHandsOnMortar({ bob: 1, feet: STANCE, mortar: { middle: [32, 27], aim: LOB } }),
  // Boom: the flash, and the tube kicks back a pixel.
  withHandsOnMortar({ bob: 1, feet: STANCE, mortar: kickedBack({ middle: [32, 27], aim: LOB }), shot: 'flash' }),
  // Smoke rolls up out of the muzzle as it steadies again.
  withHandsOnMortar({ bob: 1, feet: STANCE, mortar: { middle: [32, 27], aim: LOB }, shot: 'smoke' }),
]

export const rows = { idle: IDLE, attack: ATTACK }

const IRON_HAT = material('#8a92a4')
const STRAP = material('#7a4a2c')
const BUCKLE = '#e2b848'

export const draw = (canvas, pose) => {
  drawSkeleton(canvas, pose, {
    onBody: (c, j) => drawStrap(c, j),
    onHead: (c, j) => drawKettleHat(c, j.head),
    inFront: (c) => {
      drawHandMortar(c, pose.mortar)
      boneHand(c, pose.front)
      boneHand(c, pose.back)
      if (pose.shot === 'flash') drawMuzzleFlash(c, pose.mortar)
      if (pose.shot === 'smoke') drawMortarSmoke(c, pose.mortar)
    },
  })
}

/** A leather strap from the back shoulder down across the ribs to the front hip, with a gold buckle. */
const drawStrap = (canvas, j) => {
  const from = [j.backShoulder[0] - 1, j.backShoulder[1]]
  const to = [j.frontHip[0] + 2, j.frontHip[1] - 1]
  canvas.line(from, to, 2, STRAP, { edge: false })
  // The buckle sits halfway along the strap.
  canvas.dots([[Math.round((from[0] + to[0]) / 2), Math.round((from[1] + to[1]) / 2)]], BUCKLE)
}

/** A dented iron kettle hat: a round low dome with a wide flat brim, and a shine on top. */
const drawKettleHat = (canvas, [hx, hy]) => {
  canvas.ellipse(hx, hy - 6, 6.5, 4, IRON_HAT)
  canvas.rect(hx - 10, hy - 4, hx + 10, hy - 3, IRON_HAT)
  // The dent, and a bright spot where the light hits the dome.
  canvas.dots([[hx + 2, hy - 8], [hx + 3, hy - 8]], tint(IRON_HAT.base, -0.35))
  canvas.dots([[hx - 3, hy - 8]], '#ffffff')
}
