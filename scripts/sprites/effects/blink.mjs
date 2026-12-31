/**
 * Blink (Vairess's Fae talent): she pops out of one place and into another. The first three frames
 * are the pop out: a ring of sparkles squeezing in to a bright point and gone. The last three are
 * the pop in: a flash, and a ring of sparkles bursting outward and fading. Played on her (the game
 * can play the first half where she leaves and the second where she lands, or the whole of it once).
 */
import { disc, ring, turn, twinkle } from './parts/shapes.mjs'

export const id = 'blink'
export const frames = 6
export const size = 32

/** The ring's size each frame: squeezing in (pop out), then bursting out (pop in). */
const RING_SIZES = [12, 7, 3, 4, 9, 13]
/** How many sparkles go round the ring. */
const SPARKLES = 8

export const draw = (canvas, frame) => {
  const radius = RING_SIZES[frame]
  if (frame === 2 || frame === 3) drawFlash(canvas, frame)
  if (frame > 0 && frame < 5) ring(canvas, 16, 16, radius, 1, frame < 3 ? '#f9a8d4aa' : '#99f6e4aa')
  for (let i = 0; i < SPARKLES; i++) drawSparkle(canvas, i, radius, frame)
}

/** The bright point where she vanishes and reappears: white, with a pink glow round it. */
const drawFlash = (canvas, frame) => {
  disc(canvas, 16, 16, frame === 2 ? 3 : 4.5, '#f9a8d4aa')
  disc(canvas, 16, 16, frame === 2 ? 1.5 : 2.5, '#ffffff')
}

/** One sparkle on the ring, the ring turning a little each frame; they shrink as the pop in fades. */
const drawSparkle = (canvas, i, radius, frame) => {
  const [x, y] = turn([16, 16 - radius], [16, 16], (i * Math.PI * 2) / SPARKLES + frame * 0.3).map(Math.round)
  twinkle(canvas, x, y, frame === 5 ? 0 : 1, i % 2 ? '#f9a8d4' : '#5eead4', '#ffffff')
}
