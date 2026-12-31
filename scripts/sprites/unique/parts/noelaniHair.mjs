/**
 * Noelani's own hair (n): long and blue, spiky anime-style on top, falling down her back in
 * gentle waves. It's hers alone (no hero picks it in src/config/heroLooks.ts), drawn on every
 * frame of her sheet by scripts/sprites/unique/noelani.mjs.
 *
 * Like every hair style (scripts/sprites/hair.mjs, whose helpers this uses) it's drawn around the
 * head joint of the pose, so it moves with her head in every row:
 * 1. sharp spikes standing up and sweeping back off the crown,
 * 2. the long wavy hair down her back, ending in a few pointed tips,
 * 3. the round cap over the skull, then the face cut back out of it,
 * 4. spiky bangs over the forehead and a pointed lock past the jaw on the far side,
 * 5. strand lines that follow the waves, and a shine on top.
 * All points are offsets from the middle of the head (x to the right, where she faces; y down).
 */
import { joints } from '../../frame.mjs'
import { around, eraseFace, flat, hairMaterial, shine, skullCap } from '../../hair.mjs'
import { HAIR_ID } from './noelaniLook.mjs'

/** How far the waves swing left and right, in pixels (a guess: big enough to see at 48 x 48, small enough to stay gentle). */
const WAVE_SIZE = 1.2
/** How many pixels down the hair falls for one whole wave (left, right and back). */
const WAVE_LENGTH = 12
/** How far below the head's middle her hair ends: a little past the long style's, at the small of her back. */
const HAIR_END = 26

/**
 * The spikes on top: each a triangle (two corners on the crown, then the point), sweeping back
 * off the head. The frame has only a couple of pixels above her head, so they lean back more than up.
 */
const TOP_SPIKES = [
  [[-10, -1], [-9, -5], [-16, -5]],
  [[-9, -4], [-6, -8], [-15, -11]],
  [[-7, -7], [-2, -10], [-9, -12]],
  [[-3, -9], [2, -10], [-1, -12.5]],
  [[2, -9], [6, -8], [6.5, -12]],
]

/** Spiky bangs over the forehead: three sharp points hanging down, the longest at the front. */
const BANGS = [[0, -7], [4, -10], [9, -7], [11, -1], [8.5, -4.5], [7, -2], [5.5, -4.5], [3.5, -1.5], [2, -4.5], [0.5, -3]]

/** The far side: a lock framing the face down past the jaw, ending in a point. */
const FAR_LOCK = [[7, -6], [10.5, -4], [11.5, 5], [10.5, 10], [9, 5]]

/** A draw function for her hair on one frame (the same shape as hairDrawer's in hair.mjs). */
export const noelaniHairDrawer = () => {
  const mat = hairMaterial(HAIR_ID)
  return (canvas, pose) => {
    const [x, y] = joints(pose).head
    drawNoelaniHair(canvas, x, y, mat, pose)
  }
}

/** All of her hair, back to front, around the head at (x, y). */
const drawNoelaniHair = (canvas, x, y, mat, pose) => {
  for (const spike of TOP_SPIKES) canvas.polygon(around(x, y, spike), mat)
  canvas.polygon(around(x, y, wavyBackHair(pose.bob)), mat)
  skullCap(canvas, x, y, mat)
  canvas.polygon(around(x, y, FAR_LOCK), mat)
  eraseFace(canvas, x, y)
  canvas.polygon(around(x, y, BANGS), mat)
  waveStrands(canvas, x, y, mat, pose.bob)
  spikeStrands(canvas, x, y, mat)
  shine(canvas, x, y, mat, [[-4, -8], [-3, -8], [-2, -9], [-1, -9]])
}

/**
 * How far the waves push the hair sideways at `down` pixels below the head's middle. It starts at
 * nothing at the nape and grows a little toward the ends, the way loose waves get wider as they fall.
 * `sway` (the pose's bob) nudges the ends back a touch when she breathes or steps.
 */
const waveAt = (down, sway) => {
  const fall = Math.max(0, down - 3) / HAIR_END
  return Math.sin((down / WAVE_LENGTH) * 2 * Math.PI) * WAVE_SIZE * (0.5 + fall) - sway * fall
}

/**
 * The long hair down her back as one outline: down the outside edge (her back side, the left),
 * along the pointed tips at the bottom, then back up the inside edge to the nape. Both edges
 * follow the same wave, so the whole curtain bends gently left and right.
 */
const wavyBackHair = (sway) => {
  const outside = []
  const inside = []
  for (let down = -4; down <= HAIR_END; down += 2) {
    const wave = waveAt(down, sway)
    // A little wider below the shoulders, where the hair spreads out.
    const spread = down > 6 ? 1 : down / 6
    outside.push([-11.5 - spread + wave, down])
    if (down >= 6) inside.push([-3 + wave, down])
  }
  const end = waveAt(HAIR_END, sway)
  // Three pointed tips at the bottom, from the outside in, the middle one longest.
  const tips = [[-11 + end, HAIR_END + 3], [-9.5 + end, HAIR_END], [-7.5 + end, HAIR_END + 4], [-6 + end, HAIR_END], [-4 + end, HAIR_END + 2.5]]
  return [...outside, ...tips, ...inside.reverse(), [-1.5, 4], [0, 3]]
}

/** Darker strand lines down the back hair that bend with the waves, so the waves read even inside it. */
const waveStrands = (canvas, x, y, mat, sway) => {
  for (const across of [-8]) {
    for (let down = 4; down < HAIR_END; down += 1) {
      const from = [x + across + waveAt(down, sway), y + down]
      const to = [x + across + waveAt(down + 1, sway), y + down + 1]
      canvas.line(from, to, 1, flat(mat.shade), { edge: false })
    }
  }
}

/** A dark line up the middle of a few spikes, so each spike reads on its own. */
const spikeStrands = (canvas, x, y, mat) => {
  const lines = [[[-10, -4], [-13, -5]], [[-8, -7], [-12, -10]], [[-5, -9], [-8, -11]]]
  for (const [[x0, y0], [x1, y1]] of lines) canvas.line([x + x0, y + y0], [x + x1, y + y1], 1, flat(mat.shade), { edge: false })
}
