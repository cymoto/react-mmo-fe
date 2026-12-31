/**
 * Fae trick (Vairess's Fae talent): a shimmer over her. For ten turns the first hit that would kill
 * her becomes a dodge instead, and the fight card plays this shimmer again when it does. Wavy
 * see-through bands of pastel light ripple up over her, with a few twinkles, as if she's not quite
 * where she seems to be.
 */
import { twinkle } from './parts/shapes.mjs'

export const id = 'faeTrick'
export const frames = 4
export const size = 32

/** The bands of light, bottom to top: a pastel rainbow, see-through. */
const BANDS = ['#f9a8d4b3', '#c4b5fdb3', '#99f6e4b3', '#fde68ab3']
/** How far apart the bands are, in pixels. */
const BAND_GAP = 6

export const draw = (canvas, frame) => {
  BANDS.forEach((color, i) => drawBand(canvas, 26 - i * BAND_GAP - frame * 1.5, color, frame + i))
  twinkle(canvas, frame % 2 ? 7 : 24, 8 + frame * 3, 1, '#c4b5fd', '#ffffff')
  twinkle(canvas, frame % 2 ? 25 : 8, 22 - frame * 2, 1, '#f9a8d4', '#ffffff')
}

/** One wavy band of light across the middle at height `y`, two pixels thick, its wave set by `phase`. */
const drawBand = (canvas, y, color, phase) => {
  for (let x = 5; x < 27; x++) {
    const wave = Math.round(y + Math.sin((x + phase * 3) / 2.5) * 1.5)
    canvas.set(x, wave, color)
    canvas.set(x, wave + 1, color)
  }
}
