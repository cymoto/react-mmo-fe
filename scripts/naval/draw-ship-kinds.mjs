/**
 * Draws three pictures per kind of ship (the kinds are in src/config/port.ts), each 48 wide x 72 tall:
 * - ships/<kind>-side.svg: side-on, bow pointing RIGHT (painted here),
 * - ships/<kind>-up.svg: sailing up the screen, stern toward us (painted by end-views.mjs),
 * - ships/<kind>-down.svg: sailing down the screen, bow toward us (painted by end-views.mjs).
 * All three are drawn from the same plan below.
 *
 * The view is 3/4, like the characters: you see the hull's near side (with its cannon ports)
 * and a thin strip of the deck from a little above. The bottom 48 x 48 is the ship's own tile,
 * where the hull and its waterline sit; the masts and sails stick up into the top 24 rows,
 * over the tile above. The battle screen mirrors the picture for a ship facing left.
 *
 * The player's port builds three kinds, drawn with white sails (the battle screen tints by side):
 * - transport: short, deep and wide with a blunt bow, one mast up front and an open deck of crates and barrels, no cannons.
 * - escort: a slim, pointed warship with two masts and a jib, 4 cannon ports.
 * - ship-of-the-line: a big dark warship with a gold stripe, three masts, two gun decks of 4 ports (8), stern lanterns.
 * Pirates sail the other three, with dark tarred wood and black sails that carry a white skull:
 * - skiff: small and low, one slanted triangular (lateen) sail, 2 cannon ports.
 * - skirmisher: medium, dark red stripe, two masts (the big sail with a skull), 4 cannon ports.
 * - raider: big, red stripe, three masts (the middle big sail with a skull), 6 cannon ports.
 *
 * Every ship is described by a plan (an object of numbers below); the paint functions turn a
 * plan into pixels.
 */
import { material } from '../pixel-canvas.mjs'
import { savePicture } from './naval-canvas.mjs'
import { SIDE_WIDTH, SidePainter, flatColour } from './side-painter.mjs'
import { paintShipEnd } from './end-views.mjs'

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

const CANNON = material('#3a3f4b')
const PORT = '#1b1f2a' // the dark opening a cannon pokes out of
const MAST = material('#5a3a20')
const ROPE = '#8c7a5b'
const CRATE = material('#d2a05a') // pale pine, so the crates stand out from the deck
const BARREL = material('#7a4628')
const HOOP = '#4a4f5a' // the iron bands round a barrel
const GRATE = '#5c3f24' // the cargo hatch's grating
const LANTERN = '#ffd34d'
const BONE = '#ece6d6' // the skull painted on pirate sails
const SKULL_EYE = '#15121e'
const FOAM = '#eef8fa' // the white water where the hull meets the sea
const FOAM_SHADE = '#9fd0d8'

/** The player's ships: warm brown wood and white sails. */
const PLAYER_LOOK = {
  hull: material('#6b4426'),
  rail: '#9a6c3e', // the top edge of the hull's side, catching the light
  deck: material('#b0814f'),
  quarterdeck: material('#9a6c3e'),
  seam: '#7f5a35',
  sail: material('#eef0ea'),
}

/** Pirate ships: near-black tarred wood, a greyer deck and black sails. */
const PIRATE_LOOK = {
  hull: material('#3a2a22'),
  rail: '#5e4a38',
  deck: material('#8a7058'),
  quarterdeck: material('#6e5642'),
  seam: '#5e4a38',
  sail: material('#2c2a30'),
}

// ---------------------------------------------------------------------------
// The plans, one per kind (all numbers are pixels in the 48 x 72 picture, bow on the right)
// - stern / bow: the columns of the hull's back end and front tip.
// - rail: the row of the top edge of the hull's near side, in the middle of the ship.
// - water: the row where the hull meets the sea (the foam line is drawn there).
// - deck: how many rows of deck show above the rail (the "from a little above" part of 3/4).
// - castle: the raised deck at the back: how long it is and how many rows it rises.
// - bowRise: how many rows the bow's tip rises above the rail.
// - blunt: a rounded, upright bow (the transport) instead of a raked, pointed one.
// - bowsprit: the pole sticking forward out of the bow.
// - stripe: a painted band along the hull's side, as rows below the rail.
// - gunDecks: each row of cannon ports: how far below the rail and how many ports.
// - masts: each mast's column and top row, and its square sails (top row, bottom row,
//   half width; skull: true paints the pirates' skull on it).
// - jib: a triangular sail from the bowsprit to the front mast.
// - lateen: the skiff's slanted triangular sail in place of square ones.
// - cargo: crates, barrels and a hatch on the open deck (the transport).
// - lanterns: stern lanterns and lit stern windows (the Ship of the Line).
// ---------------------------------------------------------------------------

const PLANS = {
  transport: {
    look: PLAYER_LOOK,
    stern: 4, bow: 42, rail: 50, water: 63, deck: 5,
    castle: { length: 6, rise: 2 }, bowRise: 2, blunt: true,
    gunDecks: [],
    masts: [{ x: 32, top: 12, sails: [{ top: 14, bottom: 26, half: 7 }, { top: 28, bottom: 43, half: 10 }] }],
    cargo: true,
  },
  escort: {
    look: PLAYER_LOOK,
    stern: 3, bow: 43, rail: 50, water: 63, deck: 4,
    castle: { length: 7, rise: 3 }, bowRise: 3, bowsprit: true,
    gunDecks: [{ below: 3, ports: 4 }],
    masts: [
      { x: 18, top: 4, sails: [{ top: 6, bottom: 20, half: 7 }, { top: 22, bottom: 43, half: 9 }] },
      { x: 32, top: 10, sails: [{ top: 12, bottom: 24, half: 6 }, { top: 26, bottom: 43, half: 8 }] },
    ],
    jib: true,
  },
  'ship-of-the-line': {
    look: { ...PLAYER_LOOK, hull: material('#3e2c20'), rail: '#6a4c34' },
    stern: 1, bow: 43, rail: 45, water: 63, deck: 4,
    castle: { length: 12, rise: 5 }, bowRise: 4, bowsprit: true,
    stripe: { colour: material('#d9b44a'), rows: [7, 9] },
    gunDecks: [{ below: 3, ports: 4 }, { below: 10, ports: 4 }],
    masts: [
      { x: 11, top: 10, sails: [{ top: 12, bottom: 22, half: 5 }, { top: 24, bottom: 35, half: 7 }] },
      { x: 23, top: 0, sails: [{ top: 2, bottom: 12, half: 6 }, { top: 14, bottom: 25, half: 8 }, { top: 27, bottom: 39, half: 10 }] },
      { x: 34, top: 4, sails: [{ top: 6, bottom: 16, half: 6 }, { top: 18, bottom: 28, half: 8 }, { top: 30, bottom: 39, half: 9 }] },
    ],
    jib: true,
    lanterns: true,
  },
  skiff: {
    look: PIRATE_LOOK,
    stern: 9, bow: 41, rail: 54, water: 63, deck: 3,
    castle: { length: 5, rise: 2 }, bowRise: 2, bowsprit: true,
    gunDecks: [{ below: 3, ports: 2 }],
    masts: [],
    lateen: { mastX: 25, aft: [13, 14], fore: [39, 48], clew: [15, 49] },
  },
  skirmisher: {
    look: PIRATE_LOOK,
    stern: 4, bow: 42, rail: 51, water: 63, deck: 4,
    castle: { length: 7, rise: 3 }, bowRise: 3, bowsprit: true,
    stripe: { colour: material('#7a2424'), rows: [1, 3] },
    gunDecks: [{ below: 4, ports: 4 }],
    masts: [
      { x: 18, top: 4, sails: [{ top: 6, bottom: 18, half: 7 }, { top: 20, bottom: 44, half: 10, skull: true }] },
      { x: 32, top: 10, sails: [{ top: 12, bottom: 24, half: 6 }, { top: 26, bottom: 44, half: 8 }] },
    ],
  },
  raider: {
    look: PIRATE_LOOK,
    stern: 2, bow: 43, rail: 48, water: 63, deck: 4,
    castle: { length: 9, rise: 4 }, bowRise: 3, bowsprit: true,
    stripe: { colour: material('#9b2c2c'), rows: [1, 3] },
    gunDecks: [{ below: 4, ports: 6 }],
    masts: [
      { x: 11, top: 12, sails: [{ top: 14, bottom: 24, half: 5 }, { top: 26, bottom: 38, half: 7 }] },
      { x: 23, top: 0, sails: [{ top: 2, bottom: 14, half: 7 }, { top: 16, bottom: 42, half: 10, skull: true }] },
      { x: 35, top: 6, sails: [{ top: 8, bottom: 19, half: 6 }, { top: 21, bottom: 42, half: 8 }] },
    ],
  },
}

// ---------------------------------------------------------------------------
// Where the parts of a plan are
// ---------------------------------------------------------------------------

/** The column where the raised deck at the back ends. */
const castleEnd = (plan) => {
  return plan.stern + plan.castle.length
}

/** The row of the raised back deck's top edge. */
const castleTop = (plan) => {
  return plan.rail - plan.castle.rise
}

/** The row of the deck's far edge (the top of the strip of deck we see over the near rail). */
const deckTop = (plan) => {
  return plan.rail - plan.deck
}

/** The row a mast stands on: the middle of the strip of deck. */
const mastFoot = (plan) => {
  return plan.rail - Math.floor(plan.deck / 2)
}

/**
 * The corner points of the hull's near side, walked clockwise from the top of the stern:
 * along the raised back deck, down to the main rail, up to the bow's tip, down the bow
 * (the stem) to the waterline, back along the waterline, and up the stern.
 */
const hullSidePoints = (plan) => {
  const { stern, bow, rail, water } = plan
  const back = castleEnd(plan)
  const top = castleTop(plan)
  const stem = plan.blunt
    ? [[bow, rail + 3], [bow - 2, water - 3], [bow - 5, water]]
    : [[bow - 2, rail + 2], [bow - 5, water - 3], [bow - 8, water]]
  return [[stern, top], [back, top], [back, rail], [bow - 6, rail], [bow, rail - plan.bowRise], ...stem, [stern + 4, water], [stern + 1, water - 4]]
}

/** The columns of a row of cannon ports, spread evenly between the back deck and the bow. */
const portColumns = (plan, ports) => {
  const first = castleEnd(plan) + 1
  const last = plan.bow - 13
  if (ports === 1) return [Math.round((first + last) / 2)]
  return Array.from({ length: ports }, (_, i) => Math.round(first + ((last - first) * i) / (ports - 1)))
}

// ---------------------------------------------------------------------------
// The parts of a ship
// ---------------------------------------------------------------------------

/** The strip of planked deck we see over the near rail, the far rail behind it, and the raised back deck. */
const paintDecks = (p, plan) => {
  const { rail, bow, look } = plan
  const back = castleEnd(plan)
  const top = deckTop(plan)
  p.shape([[back, top], [bow - 8, top], [bow - 1, rail - plan.bowRise], [bow - 6, rail + 1], [back, rail + 1]], look.deck, { edge: false })
  for (let y = top + 2; y < rail; y += 2) p.flat(back + 1, y, bow - 8, y + 1, look.seam) // seams between the planks
  p.flat(back, top, bow - 8, top + 1, look.hull.shade) // the far rail
  const raised = castleTop(plan)
  p.box(plan.stern + 1, raised - plan.deck + 1, back + 1, raised + 1, look.quarterdeck, { edge: false })
  p.flat(plan.stern + 1, raised - plan.deck + 1, back + 1, raised - plan.deck + 2, look.hull.shade)
}

/** The bowsprit: a pole leaning up and forward out of the bow. */
const paintBowsprit = (p, plan) => {
  const tip = plan.rail - plan.bowRise
  p.line([plan.bow - 4, tip + 1], [SIDE_WIDTH - 1, tip - 5], 2, MAST, { edge: false })
}

/** The hull's near side: shaded wood with plank seams, the rail along its top and a painted stripe if the plan has one. */
const paintHullSide = (p, plan) => {
  const { hull } = plan.look
  p.shape(hullSidePoints(plan), hull)
  const seam = { base: hull.shade, light: hull.base, shade: hull.shade, edge: hull.edge }
  for (let y = plan.rail + 3; y < plan.water - 1; y += 3) p.recolorRows(y, y + 1, hull, seam)
  p.flat(castleEnd(plan), plan.rail, plan.bow - 6, plan.rail + 1, plan.look.rail)
  p.flat(plan.stern + 1, castleTop(plan), castleEnd(plan) + 1, castleTop(plan) + 1, plan.look.rail)
  if (plan.stripe) {
    const [from, to] = plan.stripe.rows
    p.recolorRows(plan.rail + from, plan.rail + to, hull, plan.stripe.colour)
  }
}

/** One cannon port: a dark square opening with the round muzzle of a cannon poking out at us. */
const paintPort = (p, plan, x, y) => {
  p.flat(x - 1, y - 1, x + 3, y, plan.look.hull.shade) // the port's lid, swung up
  p.flat(x - 1, y, x + 3, y + 3, PORT)
  p.flat(x, y + 1, x + 2, y + 3, CANNON.base)
  p.flat(x, y + 1, x + 1, y + 2, CANNON.light)
}

/** Every row of cannon ports along the hull's side. */
const paintPorts = (p, plan) => {
  for (const { below, ports } of plan.gunDecks) {
    for (const x of portColumns(plan, ports)) paintPort(p, plan, x, plan.rail + below)
  }
}

/** A mast: a pole from the deck up to its top. */
const paintMast = (p, plan, mast) => {
  p.box(mast.x - 1, mast.top, mast.x + 1, mastFoot(plan), MAST, { edge: false })
}

/**
 * A square sail hanging from its yard (the pole across the mast). The wind blows from
 * behind, so the sail bellies out toward the bow: its front edge bulges forward.
 * A pirate sail can carry a skull.
 */
const paintSquareSail = (p, plan, x, { top, bottom, half, skull }) => {
  const height = bottom - top
  const left = x - half
  const right = x + half
  p.shape(
    [[left, top + 1], [right, top + 1], [right + 2, top + height * 0.35], [right + 2, top + height * 0.7], [right, bottom], [left + 1, bottom], [left, top + height * 0.6]],
    plan.look.sail,
  )
  p.flat(left - 1, top, right + 2, top + 1, ROPE) // the yard
  if (skull) paintSkull(p, x - 2, top + Math.floor(height / 2) - 2)
}

/** A white skull five pixels across: round head, dark eyes, teeth. */
const paintSkull = (p, x, y) => {
  const SKULL = ['.###.', '#####', '#.#.#', '#####', '.#.#.']
  SKULL.forEach((row, dy) => {
    ;[...row].forEach((pixel, dx) => {
      if (pixel === '#') p.flat(x + dx, y + dy, x + dx + 1, y + dy + 1, BONE)
      else if (dy === 2) p.flat(x + dx, y + dy, x + dx + 1, y + dy + 1, SKULL_EYE)
    })
  })
}

/** A small pennant flying forward from the top of the tallest mast. */
const paintPennant = (p, plan, mast) => {
  p.shape([[mast.x + 1, mast.top], [mast.x + 7, mast.top + 1], [mast.x + 1, mast.top + 3]], plan.look.sail)
}

/** The jib: a triangular sail stretched from the bowsprit's tip back to the front mast. */
const paintJib = (p, plan) => {
  const fore = plan.masts[plan.masts.length - 1]
  const tip = plan.rail - plan.bowRise - 5
  p.shape([[SIDE_WIDTH - 2, tip], [fore.x + 2, fore.top + 3], [fore.x + 3, deckTop(plan) - 2]], plan.look.sail)
}

/**
 * The skiff's lateen sail: a long slanted yard, high at the back and low at the front,
 * with the black triangular sail hanging under it, held up by a short mast, and a skull.
 */
const paintLateenSail = (p, plan) => {
  const { mastX, aft, fore, clew } = plan.lateen
  // Where the mast meets the yard: the yard's height at the mast's column.
  const meet = Math.round(aft[1] + ((fore[1] - aft[1]) * (mastX - aft[0])) / (fore[0] - aft[0]))
  p.box(mastX - 1, meet - 2, mastX + 1, mastFoot(plan), MAST, { edge: false })
  p.shape([aft, fore, clew], plan.look.sail)
  p.line(aft, fore, 1.5, flatColour(ROPE), { edge: false, flat: true })
  paintSkull(p, Math.round((aft[0] + fore[0] + clew[0]) / 3) - 4, Math.round((aft[1] + fore[1] + clew[1]) / 3) - 1)
}

/** The transport's open deck: crates stacked at the back, barrels in the middle and a cargo hatch up front. */
const paintCargo = (p, plan) => {
  const floor = plan.rail + 1 // they stand on the deck, their bottoms hidden behind the near rail
  const back = castleEnd(plan)
  paintCrate(p, back + 2, floor - 8, 7)
  paintCrate(p, back + 3, floor - 13, 5)
  for (const x of [back + 10, back + 15]) paintBarrel(p, x, floor - 7)
  for (let x = plan.bow - 17; x < plan.bow - 10; x += 2) p.flat(x, deckTop(plan) + 1, x + 1, plan.rail, GRATE)
}

/** A wooden crate `size` pixels across, its top-left corner at (x, y), with a plank across it. */
const paintCrate = (p, x, y, size) => {
  p.box(x, y, x + size, y + size, CRATE)
  p.flat(x + 1, y + Math.floor(size / 2), x + size - 1, y + Math.floor(size / 2) + 1, CRATE.shade)
}

/** A barrel standing up, its top-left corner at (x, y): a rounded body with two iron hoops. */
const paintBarrel = (p, x, y) => {
  p.shape([[x + 1, y], [x + 4, y], [x + 5, y + 2], [x + 5, y + 6], [x + 4, y + 8], [x + 1, y + 8], [x, y + 6], [x, y + 2]], BARREL)
  p.flat(x + 1, y, x + 4, y + 1, BARREL.light) // the lid catching the light
  for (const hoop of [y + 2, y + 5]) p.flat(x, hoop, x + 5, hoop + 1, HOOP)
}

/** Lit stern windows along the raised back deck and a lantern on a post at the very back. */
const paintLanterns = (p, plan) => {
  const top = castleTop(plan)
  p.box(plan.stern + 1, top - 4, plan.stern + 2, top, MAST, { edge: false })
  p.flat(plan.stern, top - 6, plan.stern + 3, top - 3, LANTERN)
  for (let x = plan.stern + 3; x < castleEnd(plan) - 1; x += 3) p.flat(x, top + 2, x + 2, top + 4, LANTERN)
}

/** The white water along the waterline and the bow wave, drawn over the dark outline there. */
const paintFoam = (p, plan) => {
  const { canvas } = p
  const tipAtWater = plan.bow - (plan.blunt ? 5 : 8)
  for (let x = plan.stern + 3; x <= tipAtWater; x++) canvas.set(x, plan.water, x % 3 === 0 ? FOAM_SHADE : FOAM)
  for (const [dx, dy] of [[1, 0], [2, 0], [3, -1], [3, 1], [4, 1], [5, 1]]) canvas.set(tipAtWater + dx, plan.water + dy, FOAM)
  for (const dx of [0, 2, 5]) canvas.set(plan.stern + 2 + dx, plan.water + 1, FOAM_SHADE)
}

/** One kind of ship facing right, outlined, with its foam. Drawn back to front: far things first. */
const paintShip = (plan) => {
  const p = new SidePainter()
  paintDecks(p, plan)
  if (plan.cargo) paintCargo(p, plan)
  for (const mast of plan.masts) paintMast(p, plan, mast)
  for (const mast of plan.masts) {
    for (const sail of mast.sails) paintSquareSail(p, plan, mast.x, sail)
  }
  if (plan.masts.length > 0) paintPennant(p, plan, plan.masts.reduce((tallest, mast) => (mast.top < tallest.top ? mast : tallest)))
  if (plan.lateen) paintLateenSail(p, plan)
  if (plan.bowsprit) paintBowsprit(p, plan)
  if (plan.jib) paintJib(p, plan)
  paintHullSide(p, plan)
  paintPorts(p, plan)
  if (plan.lanterns) paintLanterns(p, plan)
  p.canvas.outline()
  paintFoam(p, plan)
  return p.canvas
}

/** Draws every kind of ship into public/art/naval/ships/: <kind>-side.svg (facing right), <kind>-up.svg and <kind>-down.svg. */
export const drawShipKinds = () => {
  for (const [kind, plan] of Object.entries(PLANS)) {
    savePicture(`ships/${kind}-side`, paintShip(plan))
    savePicture(`ships/${kind}-up`, paintShipEnd(kind, plan, 'up'))
    savePicture(`ships/${kind}-down`, paintShipEnd(kind, plan, 'down'))
  }
}
