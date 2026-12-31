/**
 * Fairydust (Vairess's Fae talent): a cloud of glittering pink and gold fairy dust drifting down
 * over the enemies she dusts, so their attacks go wide for a few turns. Played on each dusted
 * enemy. A soft see-through pink haze, with specks of dust falling through it and a few twinkles.
 */
import { noise, oval, twinkle } from './parts/shapes.mjs'

export const id = 'fairydust'
export const frames = 4
export const size = 32

/** How many specks of dust fall through the cloud. */
const SPECKS = 14
/** The dust's colours: pink, gold and white, picked per speck. */
const DUST = ['#f9a8d4', '#fde68a', '#ffffff']

export const draw = (canvas, frame) => {
  drawHaze(canvas, frame)
  for (let i = 0; i < SPECKS; i++) drawSpeck(canvas, i, frame)
  // Two twinkles that swap places each frame, so the cloud glitters.
  twinkle(canvas, frame % 2 ? 9 : 22, frame % 2 ? 12 : 9, 2, '#f9a8d4', '#ffffff')
  twinkle(canvas, frame % 2 ? 23 : 11, frame % 2 ? 20 : 22, 1, '#fde68a', '#ffffff')
}

/** The haze: a see-through pink cloud that sinks and spreads a little each frame. */
const drawHaze = (canvas, frame) => {
  oval(canvas, 16, 13 + frame, 12 + frame / 2, 7, '#f9a8d466')
  oval(canvas, 16, 14 + frame, 9 + frame / 2, 5, '#fbcfe899')
}

/** One speck of dust: it starts at its own place and falls 4 pixels a frame, drifting side to side. */
const drawSpeck = (canvas, i, frame) => {
  const x = 4 + Math.round(noise(i) * 24 + Math.sin(frame + i) * 1.5)
  const y = 4 + ((Math.round(noise(i + 40) * 22) + frame * 4) % 26)
  canvas.set(x, y, DUST[i % DUST.length])
}
