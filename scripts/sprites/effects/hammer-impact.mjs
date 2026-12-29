/**
 * The great hammer's impact: played once on the one it smashes, the moment
 * the hammer lands (see src/config/hammerSmash.ts). The frame is as big as a
 * whole fighter and sits over them, so its bottom rows are their feet: the
 * crack and the dust are drawn there, low down, as if the hammer drove into
 * the ground at their feet.
 *
 * 1. a white flash where it lands, and the first cracks,
 * 2. the cracks run out along the ground, dust bursts up both sides, chips of
 *    stone fly,
 * 3. the dust billows bigger, the chips fly higher,
 * 4. the dust thins out and settles; only the cracks are left.
 */
import { noise, oval, thinLine, twinkle } from './parts/shapes.mjs'

export const id = 'hammer-impact'
export const frames = 4
export const size = 48

/** Where the hammer lands: the middle of the frame, on the ground line. */
const X = 24
const GROUND = 44

const FLASH = '#fff7d6'
const DUST = '#c8b48a'
const DUST_LIGHT = '#e2d3ad'
const DUST_DARK = '#8a7454'
const CRACK = '#2a1f17'
const CHIP = '#6b5a48'

export const draw = (canvas, frame) => {
  if (frame === 0) {
    oval(canvas, X, GROUND - 2, 10, 4, DUST_LIGHT)
    flash(canvas, 9)
    cracks(canvas, 6)
  } else if (frame === 1) {
    dustCloud(canvas, 1)
    cracks(canvas, 12)
    chips(canvas, 16)
  } else if (frame === 2) {
    dustCloud(canvas, 1.45)
    cracks(canvas, 17)
    chips(canvas, 24)
  } else {
    settlingDust(canvas)
    cracks(canvas, 17)
  }
}

/** A bright star where the hammer strikes: a white centre and short rays. */
const flash = (canvas, reach) => {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0, -1]]) {
    thinLine(canvas, [X, GROUND - 3], [Math.round(X + dx * reach), Math.round(GROUND - 3 + dy * reach)], FLASH)
  }
  twinkle(canvas, X, GROUND - 3, 2, FLASH)
}

/** Lumpy puffs of dust thrown up either side of where it landed, `grow` times as big. */
const dustCloud = (canvas, grow) => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const out = (4 + i * 3.5) * grow
      const up = (3 + noise(i * 7 + side) * 5) * grow
      const r = (5 - i * 0.6) * grow
      oval(canvas, X + side * out, GROUND - up, r, r * 0.8, DUST_DARK)
      oval(canvas, X + side * out - side, GROUND - up - 1, r * 0.7, r * 0.55, i % 2 ? DUST : DUST_LIGHT)
    }
  }
}

/** The last of the dust, thin and low, drifting out to the sides. */
const settlingDust = (canvas) => {
  for (const side of [-1, 1]) {
    oval(canvas, X + side * 14, GROUND - 3, 7, 2.5, DUST_DARK)
    oval(canvas, X + side * 7, GROUND - 2, 4, 1.5, DUST_DARK)
  }
}

/** Jagged cracks running out along the ground both ways, `reach` pixels long. */
const cracks = (canvas, reach) => {
  for (const side of [-1, 1]) {
    const mid = [X + side * reach * 0.5, GROUND + 1]
    const end = [X + side * reach, GROUND]
    thinLine(canvas, [X, GROUND + 1], mid.map(Math.round), CRACK)
    thinLine(canvas, mid.map(Math.round), end.map(Math.round), CRACK)
    // A short branch off each crack.
    thinLine(canvas, mid.map(Math.round), [Math.round(X + side * reach * 0.7), GROUND + 3], CRACK)
  }
}

/** Little chips of stone flying up and out, `reach` pixels from where it landed. */
const chips = (canvas, reach) => {
  for (let i = 0; i < 8; i++) {
    // Only the upper half: chips fly up out of the ground, never down into it.
    const angle = Math.PI + noise(i + 11) * Math.PI
    const d = reach * (0.7 + noise(i + 29) * 0.3)
    const x = Math.round(X + Math.cos(angle) * d)
    const y = Math.round(GROUND - 2 + Math.sin(angle) * d)
    canvas.dots([[x, y], [x + 1, y]], CHIP)
  }
}
