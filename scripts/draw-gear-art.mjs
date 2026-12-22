/**
 * Draws the pixel art for every weapon, armor and spell, and saves each one
 * as a small SVG in public/art/. Run it with:  node scripts/draw-gear-art.mjs
 *
 * How it works:
 * - Each picture is a grid of letters: 16 x 16 for weapons and spells, and
 *   24 x 28 for armor (a chibi head-to-toe figure). "." is see-through, and
 *   every other letter is a colour from that picture's palette.
 * - Armor and robes are built from shared parts (a big helmet or hood on top
 *   of a small body), so they all look alike. The Armor section says what
 *   each of their letters means.
 * - The script adds a 1-pixel dark outline around everything, which is
 *   what makes it read as pixel art.
 *
 * The art is standalone (no one is holding the weapons). Armor has helmets,
 * and robes, the vest and the combat suit have hoods, so nothing shows a face.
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
  rifle: {
    colors: { ...IRON, ...WOOD },
    rows: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '..i.............',
      '.iiiiiiiiiI.....',
      '.....lbbbbbbbbb.',
      '........iB..bbBB',
      '.........i...BBB',
      '................',
      '................',
      '................',
      '................',
      '................',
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
// Armor: a big helmet or hood on top of a small body, in a chibi (anime) style
// ---------------------------------------------------------------------------
//
// Armor pictures are 24 wide and 28 tall: a 13-row head and a 15-row body.
// The head is about as big as the body, the way chibi anime characters are drawn.
// Their letters are:
//   A = main colour, L = its light side (light comes from the top left),
//   B = its shade (the right side), T = trim, U = the trim's shade,
//   K = the dark inside of a hood or helmet (so no face shows),
//   E = eyes glinting in the dark (an anime touch that shows no face),
//   C = chain mail rings (main and shade colours in a checked pattern),
//   P and Q = a plume and its shade, O = goggle glass, H = a shine on the glass.

/** Helmets, 13 rows tall. Each one hides the face. */
const HELMETS = {
  /** A rounded great helm with a gold ridge, a red plume and a visor slit with glinting eyes. */
  plate: [
    '............PP..........',
    '...........PPQ..........',
    '..........PPQQ..........',
    '........LLATTAAB........',
    '.......LLAATTAAAB.......',
    '......LLAAATTAAABB......',
    '.....LLAAAATTAAAABB.....',
    '.....LAKKKKKKKKKKAB.....',
    '.....LAKEEKKKKEEKAB.....',
    '.....LAAAAATTAAAAAB.....',
    '.....LAAAKAKKAKAAAB.....',
    '......LAAAATTAAABB......',
    '.......BBAAAAAABB.......',
  ],
  /** A round helmet with a brim and a nose guard, over a mail hood that falls to the shoulders. */
  chain: [
    '........................',
    '..........LAAB..........',
    '........LLAAAAAB........',
    '.......LLAAAAAAAB.......',
    '......LLAAAAAAAABB......',
    '.....TTTTTTTTTTTTTU.....',
    '.....CCKKKKAAKKKKCC.....',
    '.....CCKEEKAAKEEKCC.....',
    '.....CCKKKKAAKKKKCC.....',
    '.....CCCKKKKKKKKCCC.....',
    '.....CCCCKKKKKKCCCC.....',
    '....CCCCCCCCCCCCCCCC....',
    '....CCCCCCCCCCCCCCCC....',
  ],
  /** A closed leather helmet with round goggles. */
  leather: [
    '........................',
    '..........LAAB..........',
    '........LLAAAAAB........',
    '.......LLAAAAAAAB.......',
    '......LLAAAAAAAABB......',
    '.....LLAAAAAAAAAABB.....',
    '.....TTHOOTTTTHOOTT.....',
    '.....TTOOOTTTTOOOTT.....',
    '.....LAAAAAAAAAAAAB.....',
    '.....LAAAAAAAAAAABB.....',
    '.....LLAAAAAAAAAABB.....',
    '......LAAAAAAAAAAB......',
    '.......BBAAAAAABB.......',
  ],
}

/** A big pointed hood, dark inside with two glinting eyes, and a trimmed collar. 13 rows. */
const HOOD = [
  '..........LAAB..........',
  '.........LLAAAB.........',
  '........LLAAAAAB........',
  '.......LLAAAAAAAB.......',
  '......LLAAKKKKAAAB......',
  '.....LLAAKKKKKKAAAB.....',
  '.....LAAKKKKKKKKAAB.....',
  '.....LAAKKEKKEKKAAB.....',
  '.....LAAKKEKKEKKAAB.....',
  '.....LAAKKKKKKKKAAB.....',
  '.....LLAAKKKKKKAABB.....',
  '......LAAAAAAAAAAB......',
  '.......LTTTTTTTTTB......',
]

/** The combat suit's hood: a mask inside with a glowing visor line instead of a face. 13 rows. */
const VISOR_HOOD = [
  '..........LAAB..........',
  '.........LLAAAB.........',
  '........LLAAAAAB........',
  '.......LLAAAAAAAB.......',
  '......LLAAKKKKAAAB......',
  '.....LLAAKKKKKKAAAB.....',
  '.....LAAKKKKKKKKAAB.....',
  '.....LAAKTTTTTTKAAB.....',
  '.....LAAKKKKKKKKAAB.....',
  '.....LAAKKKKKKKKAAB.....',
  '.....LLAAKKKKKKAABB.....',
  '......LAAAAAAAAAAB......',
  '.......LUUUUUUUUUB......',
]

/** A short suit: round shoulder plates, arms, a trimmed chest, a belt, gauntlets, thin legs and boots. 15 rows. */
const SUIT_BODY = [
  '..........AAAA..........',
  '......LLAAATTAAABB......',
  '....LLLLAAATTAAABBBB....',
  '....LAAB.LATTAB.LAAB....',
  '....LAAB.LATTAB.LAAB....',
  '....LAAB.LATTAB.LAAB....',
  '....UTTU.UUUUUU.UTTU....',
  '....LAAB.LAAAAB.LAAB....',
  '.........LAAAAB.........',
  '.........LA..AB.........',
  '.........TU..TU.........',
  '.........LA..AB.........',
  '........LAA..AAB........',
  '........BBB..BBB........',
  '........................',
]

/** A robe: wide sleeves with dark openings (no hands show), a stripe down the front, a trimmed hem and shoes. 15 rows. */
const ROBE_BODY = [
  '..........AAAA..........',
  '.......LLAATTAABB.......',
  '......LLAAATTAAABB......',
  '.....LLAAAATTAAAABB.....',
  '....LLAAAAATTAAAAABB....',
  '....LAAAB.LTTAB.LAAB....',
  '...LLAAAB.LTTAB.LAAABB..',
  '...UUTTTU.LTTAB.UTTTUU..',
  '...KKKKKK.LTTAB.KKKKKK..',
  '........LAATTAAB........',
  '.......LLAATTAAAB.......',
  '......LLAAATTAAABB......',
  '.....LLAAAATTAAAABB.....',
  '.....UTTTTTTTTTTTTU.....',
  '........KKK..KKK........',
]

/** A head-to-toe figure: a helmet or hood (13 rows) on a body (15 rows), 28 rows in all. */
function figure(top, body) {
  return [...top, ...body]
}

/** A colour mixed toward white (amount > 0) or black (amount < 0), for lights and shades. */
function tint(hex, amount) {
  const target = amount > 0 ? 255 : 0
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const mixed = channels.map((c) => Math.round(c + (target - c) * Math.abs(amount)))
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/**
 * Every letter's colour for one suit, from three picks: the main colour, the
 * trim and the eye glint. The light, the shades and the rest are worked out.
 */
function suitColors(main, trim, eyes = '#e8f4ff') {
  return {
    A: main,
    L: tint(main, 0.35),
    B: tint(main, -0.3),
    T: trim,
    U: tint(trim, -0.3),
    K: '#15121e',
    E: eyes,
    P: '#d83a3a',
    Q: '#9c2424',
    O: '#7dd3fc',
    H: '#f0fffc',
  }
}

const ARMOR = {
  'padded-vest': { rows: figure(HOOD, SUIT_BODY), colors: suitColors('#d8c8a4', '#7a5a3a') },
  'mage-robe': { rows: figure(HOOD, ROBE_BODY), colors: suitColors('#5a48b0', '#e2b848', '#f8d848') },
  'cleric-robes': { rows: figure(HOOD, ROBE_BODY), colors: suitColors('#e8ebf3', '#e2b848', '#7dd3fc') },
  'scholar-robes': { rows: figure(HOOD, ROBE_BODY), colors: suitColors('#8a6a48', '#5eead4', '#5eead4') },
  'combat-suit': { rows: figure(VISOR_HOOD, SUIT_BODY), colors: suitColors('#363d4a', '#5eead4') },
  'leather-armor': { rows: figure(HELMETS.leather, SUIT_BODY), colors: suitColors('#a86a3c', '#5a3620') },
  // Chain mail's body gets the checked ring pattern too, from the shoulders down.
  'chain-mail': { rows: figure(HELMETS.chain, SUIT_BODY), colors: suitColors('#aab2c4', '#6a7080'), checkeredFrom: 13 },
  'plate-armor': { rows: figure(HELMETS.plate, SUIT_BODY), colors: suitColors('#eef0f6', '#e2b848', '#7dd3fc') },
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

/** Letters that get no outline (sparkles and glows). */
const NO_OUTLINE = new Set(['*'])

// ---------------------------------------------------------------------------
// Turning letters into an SVG
// ---------------------------------------------------------------------------

/** The grid as colours (null = see-through), with one empty pixel of space on every side for the outline. */
function toPixels({ rows, colors, checkeredFrom }) {
  checkGridSize(rows)
  const pixels = Array.from({ length: rows.length + 2 }, () => Array(rows[0].length + 2).fill(null))
  rows.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter === '.') return
      const shown = ringLetter(letter, x, y, checkeredFrom)
      if (!colors[shown]) throw new Error(`No colour for "${shown}"`)
      pixels[y + 1][x + 1] = { color: colors[shown], outlined: !NO_OUTLINE.has(letter) }
    })
  })
  return pixels
}

/**
 * Chain mail rings: a "C" (and, on chain mail's body, an "A") turns into the
 * main or shade colour in a checked pattern. Every other letter stays as it is.
 */
function ringLetter(letter, x, y, checkeredFrom) {
  const isRing = letter === 'C' || (letter === 'A' && checkeredFrom !== undefined && y >= checkeredFrom)
  if (!isRing) return letter
  return (x + y) % 2 === 1 ? 'B' : 'A'
}

/** Weapons and spells are 16 x 16 and armor is 24 x 28, so a typo can't skew a picture. */
const GRID_SIZES = ['16x16', '24x28']

function checkGridSize(rows) {
  const width = rows[0].length
  const bad = rows.findIndex((row) => row.length !== width)
  if (!GRID_SIZES.includes(`${width}x${rows.length}`) || bad !== -1) {
    throw new Error(`Picture must be 16 x 16 or 24 x 28 (row ${bad} is ${rows[bad]?.length} wide, ${rows.length} rows)`)
  }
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

/** Draws every picture in a group into public/art/<folder>/<id>.svg. */
function drawAll(folder, pictures) {
  mkdirSync(join(OUT_DIR, folder), { recursive: true })
  for (const [id, picture] of Object.entries(pictures)) {
    writeFileSync(join(OUT_DIR, folder, `${id}.svg`), toSvg(addOutline(toPixels(picture))))
  }
}

drawAll('gear', { ...WEAPONS, ...ARMOR })
drawAll('spells', SPELLS)
console.log('Drew', Object.keys(WEAPONS).length + Object.keys(ARMOR).length, 'gear pictures and', Object.keys(SPELLS).length, 'spell pictures.')
