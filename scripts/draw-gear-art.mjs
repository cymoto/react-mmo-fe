/**
 * Draws the pixel art for every weapon, armor and spell, and saves each one
 * as a small SVG in public/art/. Run it with:  node scripts/draw-gear-art.mjs
 *
 * How it works:
 * - Each picture is a grid of letters, 16 wide: 16 tall for weapons and
 *   spells, 24 tall for armor (a head-to-toe figure). "." is see-through, and every
 *   other letter is a colour from that picture's palette.
 * - Armor and robes are built from shared parts (a helmet or hood on top,
 *   a full body from shoulders to boots below), so they all look alike. Their letters are:
 *   A = main colour, B = shade (the right edge), T = trim, K = the dark
 *   inside of a hood or helmet slit (so no face shows).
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
// Armor: a helmet or hood on top, and a body below
// ---------------------------------------------------------------------------

/** Helmets, 6 rows tall. Each one hides the face. */
const HELMETS = {
  /** A round leather cap with an eye slit and a band. */
  leather: [
    '......AAAA......',
    '.....AAAAAB.....',
    '....AAAAAAAB....',
    '....AKKKKKKB....',
    '....AAAAAAAB....',
    '...TTTTTTTTTT...',
  ],
  /** A pointed helmet with a nose guard and mail at the sides. */
  chain: [
    '.......AB.......',
    '......AAAB......',
    '.....AAAAAB.....',
    '....TTTTTTTT....',
    '....BKKAAKKB....',
    '....BBKAAKBB....',
  ],
  /** A closed great helm with a T-shaped visor and a gold ridge. */
  plate: [
    '......ATTB......',
    '.....AATTAB.....',
    '....AAATTAAB....',
    '....KKKKKKKB....',
    '....AAAKKAAB....',
    '....AAAKKAAB....',
  ],
}

/** An empty hood, 6 rows tall: dark inside, so no face shows. */
const HOOD = [
  '......AAAB......',
  '.....AAAAAB.....',
  '....AAKKKKAB....',
  '....AKKKKKKB....',
  '....AKKKKKKB....',
  '....AAKKKKAB....',
]

/**
 * A full suit under a helmet or hood: shoulders, arms, a trimmed chest, a belt,
 * gauntlets, legs with knee plates, and boots (rows 6 to 23).
 */
const SUIT_BODY = [
  '...AAAAAAAAAB...',
  '.AAAAAATTAAAAAB.',
  '.AA.AAATTAAB.AB.',
  '.AA.AAATTAAB.AB.',
  '.AA.AAATTAAB.AB.',
  '.AA.AAATTAAB.AB.',
  '.AA.TTTTTTTT.AB.',
  '.TT.AAAAAAAB.TT.',
  '....AAA..AAB....',
  '....AAA..AAB....',
  '....AAA..AAB....',
  '....TTT..TTT....',
  '....AAA..AAB....',
  '....AAA..AAB....',
  '....AAA..AAB....',
  '....AAA..AAB....',
  '...AAAA..AAAB...',
  '...BBBB..BBBB...',
]

/**
 * A long robe under a hood: wide sleeves with dark openings (no hands show),
 * a stripe down the front, a trimmed hem and dark shoes (rows 6 to 23).
 */
const ROBE_BODY = [
  '...AAAAAAAAAB...',
  '..AAAAATTAAAAB..',
  '.AAAAAATTAAAAAB.',
  '.AAAAAATTAAAAAB.',
  '.AAA.AATTAA.AAB.',
  '.AAA.AATTAA.AAB.',
  '.TTT.AATTAA.TTT.',
  '.KKK.AATTAA.KKK.',
  '....AAATTAAB....',
  '...AAAATTAAAB...',
  '...AAAATTAAAB...',
  '...AAAATTAAAB...',
  '..AAAAATTAAAAB..',
  '..AAAAATTAAAAB..',
  '..AAAAATTAAAAB..',
  '.AAAAAATTAAAAAB.',
  '.TTTTTTTTTTTTTT.',
  '....KK....KK....',
]

/** The combat suit's hood: like the others, with a glowing visor line inside instead of a face. */
const VISOR_HOOD = [
  '......AAAB......',
  '.....AAAAAB.....',
  '....AAKKKKAB....',
  '....AKTTTTKB....',
  '....AKKKKKKB....',
  '.....AAAAAB.....',
]

/** A head-to-toe figure: a helmet or hood (6 rows) on top of a body (18 rows), 24 rows in all. */
function figure(top, body) {
  return [...top, ...body]
}

/** Colours for the A, B, T and K letters. */
function suitColors(main, shade, trim) {
  return { A: main, B: shade, T: trim, K: '#15121e' }
}

const ARMOR = {
  'padded-vest': { rows: figure(HOOD, SUIT_BODY), colors: suitColors('#d8c8a4', '#a89470', '#7a5a3a') },
  'mage-robe': { rows: figure(HOOD, ROBE_BODY), colors: suitColors('#5a48b0', '#3c2e80', '#e2b848') },
  'cleric-robes': { rows: figure(HOOD, ROBE_BODY), colors: suitColors('#eef0f6', '#b8bed0', '#e2b848') },
  'scholar-robes': { rows: figure(HOOD, ROBE_BODY), colors: suitColors('#8a6a48', '#5e4630', '#5eead4') },
  'combat-suit': { rows: figure(VISOR_HOOD, SUIT_BODY), colors: suitColors('#2e3440', '#1f242e', '#5eead4') },
  'leather-armor': { rows: figure(HELMETS.leather, SUIT_BODY), colors: suitColors('#a86a3c', '#74462a', '#5a3620') },
  // Chain mail gets a checked pattern so it looks like rings.
  'chain-mail': { rows: figure(HELMETS.chain, SUIT_BODY), colors: suitColors('#aab2c4', '#7a8296', '#5a6070'), checkered: true },
  'plate-armor': { rows: figure(HELMETS.plate, SUIT_BODY), colors: suitColors('#f0f1f6', '#b8bed0', '#e2b848') },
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
function toPixels({ rows, colors, checkered }) {
  checkGridSize(rows)
  const pixels = Array.from({ length: rows.length + 2 }, () => Array(rows[0].length + 2).fill(null))
  rows.forEach((row, y) => {
    ;[...row].forEach((letter, x) => {
      if (letter === '.') return
      // Chain mail: every other main-colour pixel uses the shade, like rings.
      const shown = checkered && letter === 'A' && (x + y) % 2 === 1 ? 'B' : letter
      if (!colors[shown]) throw new Error(`No colour for "${shown}"`)
      pixels[y + 1][x + 1] = { color: colors[shown], outlined: !NO_OUTLINE.has(letter) }
    })
  })
  return pixels
}

/** Every picture is 16 letters wide, and 16 rows tall (24 for armor), so a typo can't skew it. */
function checkGridSize(rows) {
  const bad = rows.findIndex((row) => row.length !== 16)
  if (![16, 24].includes(rows.length) || bad !== -1) throw new Error(`Picture must be 16 wide and 16 or 24 tall (row ${bad} is ${rows[bad]?.length} wide, ${rows.length} rows)`)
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
