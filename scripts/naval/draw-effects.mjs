/**
 * Draws the small naval effects into public/art/naval/:
 * - cannonball.svg (8 x 8): a round iron shot, flying from ship to ship.
 * - splash.svg (16 x 16): water thrown up where a shot misses.
 * - musket-flash.svg (12 x 12): the bang at a musket's muzzle, to lay over a rifleman.
 *
 * In the letter grids, one letter is one pixel ('.' is see-through):
 *   w white foam, b light water, B water, d deep water,
 *   y flash core, f flash, F flash edge.
 */
import { Canvas, material } from '../pixel-canvas.mjs'
import { gridCanvas, savePicture } from './naval-canvas.mjs'

const COLOURS = {
  w: '#f4fbff',
  b: '#9fd8ef',
  B: '#4aa3d6',
  d: '#2a6f9e',
  y: '#fff8d0',
  f: '#ffd34d',
  F: '#ff8a3c',
}

const SPLASH = [
  '................',
  '.......w........',
  '...w...w....w...',
  '...b..wbw...b...',
  '..w...wbw..w....',
  '......bwb.......',
  '.w..w.bwb.w..w..',
  '.b..bwbwbwb..b..',
  '....wbbwbbw.....',
  '..w.bwwbwwb.w...',
  '..bwbbbwbbbwb...',
  '.wbbwbbbbbwbbw..',
  'wbbBBbbbbbBBbbw.',
  'bBBBBBBBBBBBBBBb',
  '.dBBdddBBdddBBd.',
  '................',
]

const MUSKET_FLASH = [
  '.....F......',
  '.....f...F..',
  '..F..f..f...',
  '...f.ff.f...',
  '....fyyff...',
  '.Fffyyyyfff.',
  '....fyyyf..F',
  '...ffyyf....',
  '..f..ff.f...',
  '.F...f...f..',
  '.....f....F.',
  '............',
]

/** A dark iron ball with a shine on its top left. */
const cannonball = () => {
  const canvas = new Canvas(8, 8)
  canvas.ellipse(4, 4, 3, 3, material('#3a3f4b'))
  canvas.dots([[2, 2], [3, 2], [2, 3]], '#9aa3b2')
  canvas.outline()
  return canvas
}

export const drawEffects = () => {
  savePicture('cannonball', cannonball())
  savePicture('splash', gridCanvas(SPLASH, COLOURS))
  savePicture('musket-flash', gridCanvas(MUSKET_FLASH, COLOURS))
}
