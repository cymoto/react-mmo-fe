/**
 * Draws the pixel art for every spell and battle grid tile (grass,
 * mountain, lake, ice), and saves each one as a small SVG in public/art/.
 * Run it with:  node scripts/draw-gear-art.mjs
 * (Armor and weapons are drawn at a higher resolution by
 * scripts/draw-armor-art.mjs and scripts/draw-weapon-art.mjs.)
 *
 * How it works:
 * - Each picture is a 16 x 16 grid of letters. "." is see-through, and every
 *   other letter is a colour from that picture's palette.
 * - The script adds a 1-pixel dark outline around everything, which is
 *   what makes it read as pixel art.
 *
 * To change a picture, edit its letters or colours here and run the script again.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art')
const OUTLINE = '#1b1f2a'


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
  barrier: {
    // A teal shield of light with a bright rim. "*" is a small gold sparkle with no outline.
    colors: { h: '#14b8a6', w: '#f0fffc', t: '#5eead4', '*': '#f8d848' },
    rows: [
      '................',
      '.*..hhhhhhhh....',
      '...hwwwwwwwwh...',
      '..hwttttttttwh..',
      '..hwtwwttwwtwh*.',
      '..hwttwwwwttwh..',
      '..hwttwwwwttwh..',
      '..hwtwwttwwtwh..',
      '...hwttttttwh...',
      '...hwttttttwh...',
      '....hwttttwh....',
      '.....hwttwh.....',
      '......hwwh......',
      '.......hh....*..',
      '................',
      '................',
    ],
  },
  haste: {
    // Two yellow speed arrows pointing right, with motion lines. "*" is a small sparkle with no outline.
    colors: { y: '#f8d848', o: '#f0a030', w: '#fff8d0', '*': '#5eead4' },
    rows: [
      '................',
      '................',
      '...*......*.....',
      '....yy....yy....',
      '....wyy...wyy...',
      '.oo..wyy...wyy..',
      '......wyy...wyy.',
      '.oooo..wyy...wyy',
      '......wyy...wyy.',
      '.oo..wyy...wyy..',
      '....wyy...wyy...',
      '....yy....yy....',
      '..........*.....',
      '...*............',
      '................',
      '................',
    ],
  },
  'ice-wall': {
    // Three pale blue ice blocks standing in a row, with white shine.
    colors: { i: '#7cc4f0', w: '#f0faff', b: '#3b82c4', '*': '#f0faff' },
    rows: [
      '................',
      '.*..............',
      '..bbbb..........',
      '..bwii.bbbb.....',
      '..bwii.bwii..*..',
      '..biii.bwii.bbbb',
      '..biii.biii.bwii',
      '..biii.biii.bwii',
      '..biii.biii.biii',
      '..biib.biii.biii',
      '..bbbb.biib.biii',
      '.......bbbb.biib',
      '............bbbb',
      '................',
      '................',
      '................',
    ],
  },
  revive: {
    // A gold ankh with white light rising around it. "*" is a small sparkle with no outline.
    colors: { y: '#f8d848', o: '#d8a020', w: '#fff8d0', '*': '#5eead4' },
    rows: [
      '................',
      '......yyyy...*..',
      '.....yo..oy.....',
      '.....y....y.....',
      '.*...yo..oy.....',
      '......yyyy......',
      '..yyyyyyyyyyyy..',
      '..ooooowwooooo..',
      '.......yy.......',
      '.......yy....*..',
      '.......yy.......',
      '..*....yy.......',
      '.......yy.......',
      '......oyyo......',
      '................',
      '................',
    ],
  },
  determination: {
    // A white speech bubble with "..." in it (the hero gathering themselves), its tail down at the left.
    // "d" is the dark dots, "*" a small teal sparkle with no outline.
    colors: { w: '#f5f7f8', g: '#c8d0d4', d: '#1b1f2a', '*': '#5eead4' },
    rows: [
      '................',
      '.............*..',
      '...wwwwwwwwww...',
      '..wwwwwwwwwwww..',
      '..wwwwwwwwwwww..',
      '..wwddwwddwwdd..',
      '..wwddwwddwwdd..',
      '..wwwwwwwwwwww..',
      '..gwwwwwwwwwwg..',
      '...gggwwggggg...',
      '....wwg.........',
      '....wg..........',
      '....g.......*...',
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
  /** Trees on grass. Anyone can walk here and shots fly through, but it's easier to dodge in the trees. */
  forest: {
    colors: { ...GRASS, t: '#2f6b2a', l: '#4a9a3a', k: '#6b4a2a', s: '#1f4a1c' },
    rows: [
      'gggggggggggggggg',
      'ggtttgggggtttggg',
      'gtllltgggtllltgg',
      'tllllttsgtlllttg',
      'tllltttsgtllttts',
      'gttttttsggtttttg',
      'ggsskssgggsskssg',
      'gggkkgggggggkkgg',
      'gggkkggtttggkkgg',
      'gggggggtlltggggg',
      'ggggggtllllttggg',
      'ggggggtllltttsgg',
      'gggggggtttttsggg',
      'gggggggggkkggggg',
      'gggggggggkkggggg',
      'gggggggggggggggg',
    ],
  },
  /** Ice from the Ice Wall spell, on grass. Nobody can walk here or shoot through it, until it melts. */
  ice: {
    colors: { ...GRASS, i: '#9fd8f5', w: '#f0faff', b: '#5aa8dc' },
    rows: [
      'gggggggggggggggg',
      'gbbbbbbbbbbbbbbg',
      'gbwwiiiiiiiiiibg',
      'gbwiiiiiiiwiiibg',
      'gbiiiiiiiwwiiibg',
      'gbiiiiiiiwiiiibg',
      'gbiiiiiiiiiiiibg',
      'gbiiwiiiiiiiiibg',
      'gbiwwiiiiiiiiibg',
      'gbiwiiiiiiiiiibg',
      'gbiiiiiiiiiwiibg',
      'gbiiiiiiiiwwiibg',
      'gbiiiiiiiiwiiibg',
      'gbiiiiiiiiiiiibg',
      'gbbbbbbbbbbbbbbg',
      'gggggggggggggggg',
    ],
  },
  /**
   * A stretch of a village's stone wall, seen from above: a walkway running up
   * and down between two rows of battlements (the wall runs down a column). Nobody can walk here, but shots and spells fly over it.
   */
  rampart: {
    colors: { s: '#8a8f99', l: '#b4b8c2', d: '#5a5f6b', k: '#3d414b', w: '#9a9ea8' },
    rows: [
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwlwwwwlwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwlwwwwwwkls',
      'sdkwwwwwwwwlwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwlwwwwksd',
      'lskwlwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
      'lskwwwwwwwwwwkls',
      'sdkwwwwwwwwwwksd',
    ],
  },
  /**
   * The gateway in a village's wall: a worn dirt road between stone posts.
   * A gate door stands on it until it's broken down; after that anyone can walk through.
   */
  gate: {
    colors: { s: '#8a8f99', l: '#b4b8c2', d: '#5a5f6b', r: '#9a7a52', p: '#b08e62', q: '#7d6040' },
    rows: [
      'slrrrrrrrrrrrrls',
      'sdrrprrrrrrqrrds',
      'slrrrrrrrrrrrrls',
      'sdrrrrqrrrrrrrds',
      'slrrrrrrrrprrrls',
      'sdrprrrrrrrrrrds',
      'slrrrrrrrrrrrqls',
      'sdrrrrrprrrrrrds',
      'slrqrrrrrrrrrrls',
      'sdrrrrrrrrrrprds',
      'slrrrrrqrrrrrrls',
      'sdrrprrrrrrrrrds',
      'slrrrrrrrrrqrrls',
      'sdrrrrrrprrrrrds',
      'slrrqrrrrrrrrrls',
      'sdrrrrrrrrrrrrds',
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

drawAll('spells', SPELLS)
drawTiles(TILES)
console.log('Drew', Object.keys(SPELLS).length, 'spells and', Object.keys(TILES).length, 'grid tiles.')
