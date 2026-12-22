/**
 * Draws the pixel art for every weapon, spell and battle grid tile (grass,
 * mountain, lake), and saves each one as a small SVG in public/art/.
 * Run it with:  node scripts/draw-gear-art.mjs
 * (Armor is drawn by scripts/draw-armor-art.mjs, at a higher resolution.)
 *
 * How it works:
 * - Each picture is a 16 x 16 grid of letters. "." is see-through, and every
 *   other letter is a colour from that picture's palette.
 * - The script adds a 1-pixel dark outline around everything, which is
 *   what makes it read as pixel art.
 *
 * The weapons are standalone art (no one is holding them).
 * To change a picture, edit its letters or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art')
const OUTLINE = '#1b1f2a'

/** Colours shared by many pictures. */
const STEEL = { w: '#f0f1f6', s: '#bec4d6', d: '#7a8296' }
const GOLD = { g: '#e2b848', G: '#aa8028' }
const WOOD = { b: '#8c5630', B: '#623a20', l: '#b07646' }
const IRON = { i: '#505664', I: '#363a46' }

// ---------------------------------------------------------------------------
// Weapons
// ---------------------------------------------------------------------------

const WEAPONS = {
  'wooden-club': {
    colors: WOOD,
    rows: [
      '................',
      '................',
      '...........ll...',
      '..........llbb..',
      '.........lbbbB..',
      '.........bbbBB..',
      '........bbbBB...',
      '.......bbBB.....',
      '......bbB.......',
      '.....bbB........',
      '....bbB.........',
      '...bbB..........',
      '..BB............',
      '................',
      '................',
      '................',
    ],
  },
  dagger: {
    colors: { ...STEEL, ...GOLD, ...WOOD },
    rows: [
      '................',
      '................',
      '................',
      '.......w........',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.....gggggG.....',
      '.......bB.......',
      '.......bB.......',
      '.......gG.......',
      '................',
      '................',
      '................',
    ],
  },
  'short-sword': {
    colors: { ...STEEL, ...GOLD, ...WOOD },
    rows: [
      '.......w........',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '.......ws.......',
      '....gggggggG....',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......gG.......',
      '................',
    ],
  },
  'sword-and-shield': {
    // A blue kite shield with a gold cross, and a sword beside it.
    colors: { ...STEEL, ...GOLD, ...WOOD, e: '#4a78c8', E: '#2f5598' },
    rows: [
      '................',
      '...........w....',
      '...........ws...',
      '.eeegEEE...ws...',
      '.eeegEEE...ws...',
      '.eeegEEE...ws...',
      '.ggggggg...ws...',
      '.eeegEEE...ws...',
      '.eeegEEE...ws...',
      '..eegEE...gggg..',
      '..eegEE....bB...',
      '...egE.....bB...',
      '....g......gG...',
      '................',
      '................',
      '................',
    ],
  },
  'hunting-bow': {
    colors: { ...WOOD, c: '#ece3cf' },
    rows: [
      '................',
      '.....cbB........',
      '.....c.bbB......',
      '.....c...bB.....',
      '.....c....bB....',
      '.....c....bB....',
      '.....c.....bB...',
      '.....c.....bB...',
      '.....c.....bB...',
      '.....c....bB....',
      '.....c....bB....',
      '.....c...bB.....',
      '.....c.bbB......',
      '.....cbB........',
      '................',
      '................',
    ],
  },
  musket: {
    // A long wooden stock with the iron barrel along its top, a brass band,
    // the flintlock in the middle, and a bayonet on the muzzle.
    colors: { ...STEEL, ...IRON, ...WOOD, g: '#c9a227' },
    rows: [
      '...............w',
      '..............ws',
      '.............ws.',
      '............ws..',
      '...........ii...',
      '..........iI....',
      '.........bi.....',
      '........gbi.....',
      '.......bbi......',
      '......bbI.......',
      '.....lbiiI......',
      '....lbbB........',
      '...lbbB.........',
      '..lbbB..........',
      '.lbbB...........',
      '.BBB............',
    ],
  },
  mortar: {
    // A short, fat iron tube pointing up at an angle, on a wooden base, with a brass band.
    colors: { ...IRON, ...WOOD, g: '#c9a227', k: '#15121e' },
    rows: [
      '................',
      '................',
      '..........iiI...',
      '.........kiiiI..',
      '........ikkiiI..',
      '.......iikiiI...',
      '......iiiiiI....',
      '.....giiiiI.....',
      '....ggiiiI......',
      '....iiiiI.......',
      '...iiiiI........',
      '...IiiII........',
      '..lbbbbbbbbB....',
      '..bbbbbbbbbB....',
      '..BB......BB....',
      '................',
    ],
  },
  'oak-staff': {
    // The gem at the top is the game's teal.
    colors: { ...WOOD, m: '#5eead4' },
    rows: [
      '................',
      '......bbb.......',
      '.....bbmbb......',
      '.....bmmmb......',
      '.....bbmbb......',
      '......bbB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......BB.......',
      '................',
    ],
  },
  'holy-mace': {
    colors: { ...STEEL, ...GOLD, ...WOOD },
    rows: [
      '................',
      '.......g........',
      '......wwsd......',
      '.....gwwsdG.....',
      '.....gwwsdG.....',
      '......wwsd......',
      '.......gG.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......gG.......',
      '................',
      '................',
    ],
  },
  'great-axe': {
    colors: { ...STEEL, ...IRON, ...WOOD },
    rows: [
      '................',
      '.......bB.......',
      '..ws...bB...sw..',
      '.wws..ibBi..sww.',
      '.wwssiibBiissww.',
      '.wwssiibBiissww.',
      '.wws..ibBi..sww.',
      '..ws...bB...sw..',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '.......bB.......',
      '......iiii......',
      '................',
      '................',
    ],
  },
}

// ---------------------------------------------------------------------------
// Spells and miracles
// ---------------------------------------------------------------------------

const SPELLS = {
  firebolt: {
    colors: { r: '#d8402a', o: '#f08a24', y: '#f8d848' },
    rows: [
      '................',
      '................',
      '..........ooo...',
      '.........oyyyo..',
      '........oyyyyyo.',
      '.......royyyyo..',
      '......rroyyyo...',
      '.....rrroooo....',
      '....rrrrro......',
      '...rrrr.........',
      '..rrr...........',
      '.rr.............',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  fireball: {
    // A big ball of fire: red at the edge, orange, yellow, and a white-hot middle.
    colors: { r: '#d8402a', o: '#f08a24', y: '#f8d848', w: '#fff7d6' },
    rows: [
      '................',
      '.......o........',
      '....o..oo..o....',
      '....oo.oyo.oo...',
      '...ooooyyoooo...',
      '..rooooyyyoooor.',
      '..rooyywwyyoor..',
      '..rooywwwwyoor..',
      '..rooywwwwyoor..',
      '..rooyywwyyoor..',
      '..rrooyyyyoorr..',
      '...rroooooorr...',
      '....rrrrrrrr....',
      '................',
      '................',
      '................',
    ],
  },
  'lightning-bolt': {
    // A zigzag bolt, yellow with a white-hot core.
    colors: { y: '#f8d848', w: '#fffbe6' },
    rows: [
      '..........ywwy..',
      '.........ywwy...',
      '........ywwy....',
      '.......ywwy.....',
      '......ywwwwwwy..',
      '..........ywy...',
      '.........ywy....',
      '........ywy.....',
      '.......ywwwwwy..',
      '..........ywy...',
      '.........yy.....',
      '........yy......',
      '.......yy.......',
      '......y.........',
      '................',
      '................',
    ],
  },
  heal: {
    // A glowing teal cross. "*" is a small gold sparkle with no outline.
    colors: { h: '#14b8a6', w: '#f0fffc', '*': '#f8d848' },
    rows: [
      '................',
      '..*.............',
      '......hhhh......',
      '......hwwh......',
      '......hwwh....*.',
      '..hhhhhwwhhhhh..',
      '..hwwwwwwwwwwh..',
      '..hwwwwwwwwwwh..',
      '..hhhhhwwhhhhh..',
      '......hwwh......',
      '......hwwh......',
      '......hhhh......',
      '.*..............',
      '................',
      '................',
      '................',
    ],
  },
}

// ---------------------------------------------------------------------------
// Battle grid tiles: these fill the whole square and get no outline
// ---------------------------------------------------------------------------

const GRASS = { g: '#4f8a3c', h: '#6aa84f', d: '#3d6e2e' }

const TILES = {
  /** Grassy plains, with lighter and darker tufts. Anyone can walk here. */
  grass: {
    colors: GRASS,
    rows: [
      'gggggggggggggggg',
      'gghgggggggggdggg',
      'ghhgggggggggggdg',
      'gggggdgggggggggg',
      'gggggggggghggggg',
      'gggggggghhgggggg',
      'gdgggggggggggdgg',
      'gggggggggggggggg',
      'ggghgggggdgggggg',
      'gghhggggggggghgg',
      'gggggggggggghhgg',
      'ggggggdggggggggg',
      'gggggggggggggggg',
      'gdggggghgggggdgg',
      'ggggggghhggggggg',
      'gggggggggggggggg',
    ],
  },
  /** A grey mountain with a snowy peak. Nobody can walk here or shoot through it. */
  mountain: {
    colors: { ...GRASS, w: '#f0f1f6', l: '#a3a8b4', s: '#7a7f8c', d: '#555a66' },
    rows: [
      'gggggggggggggggg',
      'gggggggwwggggggg',
      'ggggggwwwsgggggg',
      'gggggwwwsssggggg',
      'gggglllssssdgggg',
      'ggggllssssssdggg',
      'gggllsssssssddgg',
      'gglllssssssssddg',
      'gllsssssssssssdd',
      'llsssssssssssddd',
      'lssssdssssssdddd',
      'sssssddsssssdddd',
      'ssssdddssssddddd',
      'dddddddddddddddd',
      'dddddddddddddddd',
      'dddddddddddddddd',
    ],
  },
  /** Water with ripples. Nobody can walk here, but shots and spells fly over it. */
  lake: {
    colors: { u: '#3b82c4', c: '#7cc4f0', v: '#2c64a0' },
    rows: [
      'uuuuuuuuuuuuuuuu',
      'uuccuuuuuuuuuuuu',
      'uuuuccuuuuuvuuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuuuuuuuccuuuuu',
      'uvuuuuuuuuuccuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuccuuuuuuuuuvu',
      'uuuuuccuuuuuuuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuuuuuuuvuccuuu',
      'uuuuuuuuuuuuucuu',
      'uccuuuuuuuuuuuuu',
      'uuuccuuvuuuuuuuu',
      'uuuuuuuuuuuuuuuu',
      'uuuuuuuuuuuuuuuu',
    ],
  },
}

/** Letters that get no outline (sparkles and glows). */
const NO_OUTLINE = new Set(['*'])

// ---------------------------------------------------------------------------
// Turning letters into an SVG
// ---------------------------------------------------------------------------

/** The grid as colours (null = see-through), with one empty pixel of space on every side for the outline. */
function toPixels({ rows, colors }) {
  checkGridSize(rows)
  const pixels = Array.from({ length: rows.length + 2 }, () => Array(rows[0].length + 2).fill(null))
  rows.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter === '.') return
      if (!colors[letter]) throw new Error(`No colour for "${letter}"`)
      pixels[y + 1][x + 1] = { color: colors[letter], outlined: !NO_OUTLINE.has(letter) }
    })
  })
  return pixels
}

/** Every picture is 16 x 16, so a typo can't skew it. */
function checkGridSize(rows) {
  const bad = rows.findIndex((row) => row.length !== 16)
  if (rows.length !== 16 || bad !== -1) throw new Error(`Picture must be 16 x 16 (row ${bad} is ${rows[bad]?.length} wide, ${rows.length} rows)`)
}

/** Fills every empty pixel next to (above, below, left or right of) a drawn pixel with the outline colour. */
function addOutline(pixels) {
  const near = (x, y) => pixels[y]?.[x]?.outlined
  return pixels.map((row, y) =>
    row.map((pixel, x) => pixel ?? (near(x - 1, y) || near(x + 1, y) || near(x, y - 1) || near(x, y + 1) ? { color: OUTLINE } : null)),
  )
}

/** One <rect> for each run of same-coloured pixels in a row, to keep the file small. */
function toSvg(pixels) {
  const rects = []
  pixels.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const color = row[x]?.color
      let end = x + 1
      while (color && row[end]?.color === color) end++
      if (color) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${color}"/>`)
      x = end
    }
  })
  const width = pixels[0].length
  const height = pixels.length
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects.join('')}</svg>\n`
}

/** Draws the grid tiles into public/art/tiles/<id>.svg, edge to edge with no outline. */
function drawTiles(tiles) {
  mkdirSync(join(OUT_DIR, 'tiles'), { recursive: true })
  for (const [id, { rows, colors }] of Object.entries(tiles)) {
    checkGridSize(rows)
    const pixels = rows.map((row) => [...row].map((letter) => ({ color: colors[letter] })))
    writeFileSync(join(OUT_DIR, 'tiles', `${id}.svg`), toSvg(pixels))
  }
}

/** Draws every picture in a group into public/art/<folder>/<id>.svg. */
function drawAll(folder, pictures) {
  mkdirSync(join(OUT_DIR, folder), { recursive: true })
  for (const [id, picture] of Object.entries(pictures)) {
    writeFileSync(join(OUT_DIR, folder, `${id}.svg`), toSvg(addOutline(toPixels(picture))))
  }
}

drawAll('gear', WEAPONS)
drawAll('spells', SPELLS)
drawTiles(TILES)
console.log('Drew', Object.keys(WEAPONS).length, 'weapons,', Object.keys(SPELLS).length, 'spells and', Object.keys(TILES).length, 'grid tiles.')
