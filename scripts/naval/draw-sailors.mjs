/**
 * Draws the sailor rifleman for the rifle card, side on and facing right
 * (24 x 32 each; the card mirrors him for the ship on the right):
 * - sailor-rifleman.svg: white uniform and cap with a navy band, dark navy
 *   collar, musket with a bayonet held level at the shoulder.
 * - sailor-rifleman-fire.svg: the same pose with a flash at the muzzle.
 * - sailor-rifleman-down.svg: fallen on the deck, musket dropped beside him.
 * His feet are on row 30, so the card can stand him on the deck's floor.
 *
 * Each row below is one row of pixels, one letter per pixel ('.' is see-through):
 *   w white cloth, W white in shadow, n navy collar/band, N dark navy belt,
 *   s skin, S skin in shadow, h hair, e eye, b shoes,
 *   k musket wood, K dark wood, m musket barrel, M bayonet steel,
 *   f flash, F flash edge, y flash core.
 * The dark outline around him is added by code (canvas.outline()).
 */
import { gridCanvas, savePicture } from './naval-canvas.mjs'

const COLOURS = {
  w: '#f2f4f0',
  W: '#c4ccd4',
  n: '#23356b',
  N: '#172347',
  s: '#e8b48a',
  S: '#c98e66',
  h: '#4a3020',
  e: '#1b1f2a',
  b: '#22252e',
  k: '#8a5a30',
  K: '#5a3a20',
  m: '#5b6270',
  M: '#d5dde5',
  f: '#ffd34d',
  F: '#ff8a3c',
  y: '#fff8d0',
}

const STANDING = [
  '........................',
  '........................',
  '......wwwww.............',
  '.....wwwwwww............',
  '.....nnnnnnn............',
  '.....hhhssss............',
  '.....hhsssss............',
  '.....hhsssess...........',
  '.....hhsssss............',
  '......hSssss............',
  '.......SSss.............',
  '.....nnnnSs.............',
  '....nnnnwwww............',
  '....nnnwkkkkmmmmmmmmMMM.',
  '....nnwwkksKkkskk.......',
  '....wwwwwwwwwws.........',
  '....wwwwWWWW............',
  '....wwwwwwWW............',
  '....wwwwwwWW............',
  '....NNNNNNNN............',
  '....wwwwwwWW............',
  '....wwwwwwwW............',
  '....wwww.wwW............',
  '....wwww..wwW...........',
  '....wwWw..wwW...........',
  '....wwWw...wwW..........',
  '...wwwWw...wwW..........',
  '...wwwWw....wwW.........',
  '..wwwwWw....wwWW........',
  '..wwwwWW....wwwW........',
  '..bbbbbb....bbbbb.......',
  '........................',
]

/** The muzzle flash laid over the standing sailor: [x, y, letter]. The muzzle is at (19, 13); the flash goes round the bayonet so it still shows. */
const FLASH = [
  [19, 13, 'y'], [19, 12, 'y'], [19, 14, 'y'], [20, 12, 'f'], [20, 14, 'f'], [20, 11, 'f'], [20, 15, 'f'],
  [21, 11, 'f'], [21, 15, 'f'], [21, 12, 'F'], [21, 14, 'F'], [22, 10, 'F'], [22, 16, 'F'],
  [19, 11, 'F'], [19, 15, 'F'],
]

const FALLEN = [
  ...Array(24).fill('........................'),
  '...ss...................',
  '.hhsss.nnwwwwwwwww......',
  '.hhsesSnnwwwwwwwwwwwwWb.',
  '.hhssSnnwwwwwwwNwwwwwWb.',
  '..hhS..WWWWWWWWNWWWWWWb.',
  '....kkkkkKmmmmmmmmmMMM..',
  '........................',
  '........................',
]

/** Copies the rows and writes the flash letters over them. */
const withFlash = (rows) => {
  const grid = rows.map((row) => [...row])
  for (const [x, y, letter] of FLASH) grid[y][x] = letter
  return grid.map((row) => row.join(''))
}

/** Makes the picture and adds the dark outline around the sailor (not around the flash). */
const sailorPicture = (rows, flash = []) => {
  const canvas = gridCanvas(rows, COLOURS)
  canvas.outline()
  for (const [x, y, letter] of flash) canvas.set(x, y, COLOURS[letter])
  return canvas
}

export const drawSailors = () => {
  savePicture('sailor-rifleman', sailorPicture(STANDING))
  savePicture('sailor-rifleman-fire', sailorPicture(withFlash(STANDING), FLASH))
  savePicture('sailor-rifleman-down', sailorPicture(FALLEN))
}

/** Checks every grid is a neat rectangle, so a typo shows up straight away. */
for (const rows of [STANDING, FALLEN]) {
  if (rows.length !== 32 || rows.some((row) => row.length !== 24)) throw new Error('A sailor grid must be 24 x 32')
}
