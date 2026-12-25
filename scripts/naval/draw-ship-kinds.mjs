/**
 * Draws one set of pictures per kind of ship (the kinds are in src/config/port.ts):
 * ships/<kind>-up.svg, -down.svg, -left.svg and -right.svg (48 x 48 each).
 *
 * The player's port builds three kinds, drawn with white sails (the battle screen tints by side):
 * - transport: short and wide with a blunt bow, one sail up front and an open deck for riflemen, no cannons.
 * - escort: a slim, pointed warship with two sails and 2 cannons a side.
 * - ship-of-the-line: a big dark warship with a gold stripe, three sails, 4 cannons a side.
 * Pirates sail the other three, with dark wood and black sails that carry a white skull:
 * - skiff: small and sleek, one slanted triangular sail, 1 cannon a side.
 * - skirmisher: medium, two sails, 2 cannons a side.
 * - raider: big, red-striped, three sails, 3 cannons a side.
 *
 * Every ship is described by a plan (an object of numbers below) sailing UP, bow at the top,
 * and the shared TurnedPainter turns it for the other three directions.
 */
import { material } from '../pixel-canvas.mjs'
import { savePicture } from './naval-canvas.mjs'
import { TURNS, TurnedPainter } from './turned-painter.mjs'

/** The middle column of the 48 x 48 picture: every ship is drawn around it. */
const MID = 24

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

const CANNON = material('#3a3f4b')
const PORT = '#1b1f2a' // the dark opening a cannon pokes out of
const MAST = material('#5a3a20')
const ROPE = '#8c7a5b'
const CRATE = material('#a8763f')
const BARREL = material('#8a5a30')
const GRATE = '#5c3f24' // the cargo hatch's grating
const LANTERN = '#ffd34d'
const BONE = '#ece6d6' // the skull painted on pirate sails
const SKULL_EYE = '#15121e'

/** The player's ships: warm brown wood and white sails. */
const PLAYER_LOOK = {
  hull: material('#6b4426'),
  deck: material('#b0814f'),
  quarterdeck: material('#9a6c3e'),
  seam: '#7f5a35',
  sail: material('#eef0ea'),
}

/** Pirate ships: near-black tarred wood, a greyer deck and black sails. */
const PIRATE_LOOK = {
  hull: material('#3a2a22'),
  deck: material('#8a7058'),
  quarterdeck: material('#6e5642'),
  seam: '#5e4a38',
  sail: material('#2c2a30'),
}

// ---------------------------------------------------------------------------
// The plans, one per kind (all numbers are pixels in the "sailing up" picture)
// - bow / stern: the rows of the hull's front tip and back end.
// - beam: half the hull's width (the hull's sides are at MID - beam and MID + beam).
// - bowLength: how many rows the hull takes to widen from the tip to its full width.
// - blunt: a rounded, flat-fronted bow (the transport) instead of a pointed one.
// - sternLength: how many rows the back of the hull takes to narrow.
// - guns: the rows of the cannons on each side.
// - sails: each sail's top row, half width and height; skull: true paints the pirates' skull on it.
// - lateen: a slanted triangular sail (the skiff) in place of square sails.
// - stripe: a painted band along the hull's sides.
// - cargo: crates, barrels and a hatch on the open deck (the transport).
// ---------------------------------------------------------------------------

const PLANS = {
  transport: {
    look: PLAYER_LOOK,
    bow: 7, stern: 43, beam: 10, bowLength: 9, blunt: true, sternLength: 6,
    guns: [],
    sails: [{ y: 12, half: 12, height: 5 }],
    cargo: true,
  },
  escort: {
    look: PLAYER_LOOK,
    bow: 4, stern: 44, beam: 6, bowLength: 14, sternLength: 7, bowsprit: true,
    guns: [28, 34],
    sails: [{ y: 9, half: 8, height: 5 }, { y: 18, half: 9, height: 5 }],
  },
  'ship-of-the-line': {
    look: { ...PLAYER_LOOK, hull: material('#3e2c20') },
    bow: 3, stern: 47, beam: 10, bowLength: 14, sternLength: 6, bowsprit: true,
    stripe: material('#d9b44a'),
    guns: [29, 33, 37, 41],
    sails: [{ y: 7, half: 10, height: 5 }, { y: 15, half: 13, height: 6 }, { y: 24, half: 12, height: 5 }],
    lanterns: true,
  },
  skiff: {
    look: PIRATE_LOOK,
    bow: 10, stern: 39, beam: 4, bowLength: 11, sternLength: 5, bowsprit: true,
    guns: [30],
    lateen: true,
  },
  skirmisher: {
    look: PIRATE_LOOK,
    bow: 5, stern: 43, beam: 6, bowLength: 14, sternLength: 7, bowsprit: true,
    stripe: material('#7a2424'),
    guns: [30, 36],
    sails: [{ y: 8, half: 7, height: 5 }, { y: 17, half: 10, height: 7, skull: true }],
  },
  raider: {
    look: PIRATE_LOOK,
    bow: 2, stern: 46, beam: 8, bowLength: 16, sternLength: 7, bowsprit: true,
    stripe: material('#9b2c2c'),
    guns: [30, 34, 38],
    sails: [{ y: 6, half: 8, height: 5 }, { y: 14, half: 12, height: 7, skull: true }, { y: 24, half: 10, height: 5 }],
  },
}

// ---------------------------------------------------------------------------
// The hull's outline
// ---------------------------------------------------------------------------

/**
 * The corner points of a hull outline `inset` pixels inside the plan's outer edge:
 * the bow at the top widening to the full beam, straight sides, then a rounded stern.
 */
function hullPoints(plan, inset) {
  const half = plan.beam - inset
  const top = plan.bow + inset * (plan.blunt ? 1 : 2)
  const bottom = plan.stern - inset
  const full = plan.bow + plan.bowLength
  const sideEnd = plan.stern - plan.sternLength
  const right = [
    ...bowPoints(plan, half, top, full),
    [MID + half, sideEnd],
    [MID + half - 1, bottom - plan.sternLength / 3],
    [MID + half - Math.min(4, half - 1), bottom],
  ]
  // The left side mirrors the right side, walked back from the stern to the bow.
  const left = right.map(([x, y]) => [2 * MID - x, y]).reverse()
  return [...right, ...left]
}

/** The right half of the bow: a sharp point, or a blunt rounded front for the transport. */
function bowPoints(plan, half, top, full) {
  const length = full - top
  if (plan.blunt) {
    return [[MID, top], [MID + half * 0.45, top], [MID + half * 0.8, top + length * 0.35], [MID + half, full]]
  }
  return [[MID, top], [MID + half * 0.5, top + length * 0.25], [MID + half * 0.875, top + length * 0.625], [MID + half, full]]
}

// ---------------------------------------------------------------------------
// The parts of a ship
// ---------------------------------------------------------------------------

/** The wooden hull, a painted stripe if the plan has one, and the bowsprit pole out the front. */
function paintHull(p, plan) {
  if (plan.bowsprit) p.box(MID - 1, plan.bow - 3, MID + 1, plan.bow + 3, MAST, { edge: false })
  p.shape(hullPoints(plan, 0), plan.look.hull)
  if (plan.stripe) {
    p.shape(hullPoints(plan, 1), plan.stripe, { edge: false, flat: true })
    p.shape(hullPoints(plan, 2), plan.look.hull, { edge: false })
  }
}

/** The planked deck inside the hull, with seams between the planks. */
function paintDeck(p, plan) {
  const inset = plan.stripe ? 3 : 2
  p.shape(hullPoints(plan, inset), plan.look.deck, { edge: false })
  const half = plan.beam - inset
  for (let x = MID - half + 2; x < MID + half - 1; x += 2) p.flat(x, plan.bow + plan.bowLength, x + 1, plan.stern - plan.sternLength, plan.look.seam)
}

/** The raised deck at the back with its rail, where the captain stands. */
function paintQuarterdeck(p, plan) {
  const inset = plan.stripe ? 3 : 2
  const half = plan.beam - inset
  const top = plan.stern - plan.sternLength - 2
  const bottom = plan.stern - inset
  p.shape([[MID - half, top], [MID + half, top], [MID + half, bottom - 3], [MID + half - 1, bottom], [MID - half + 1, bottom], [MID - half, bottom - 3]], plan.look.quarterdeck)
  p.flat(MID - half + 1, top + 1, MID + half - 1, top + 2, plan.look.quarterdeck.light)
  // The big ship's stern lanterns: two gold lights at the back.
  if (plan.lanterns) {
    p.flat(MID - 3, bottom - 1, MID - 2, bottom, LANTERN)
    p.flat(MID + 2, bottom - 1, MID + 3, bottom, LANTERN)
  }
}

/** One cannon a side on each of the plan's gun rows, poking out of its port. */
function paintCannons(p, plan) {
  const left = MID - plan.beam
  const right = MID + plan.beam
  for (const y of plan.guns) {
    p.flat(left, y, left + 1, y + 2, PORT)
    p.flat(right - 1, y, right, y + 2, PORT)
    p.box(left - 3, y, left, y + 2, CANNON, { edge: false })
    p.box(right, y, right + 3, y + 2, CANNON, { edge: false })
  }
}

/** The transport's open deck: a cargo hatch in the middle, crates up front and barrels at the back. */
function paintCargo(p, plan) {
  p.box(MID - 3, 24, MID + 3, 30, CRATE)
  for (let y = 25; y < 29; y += 2) p.flat(MID - 2, y, MID + 2, y + 1, GRATE)
  for (const [x, y] of [[MID - 7, 19], [MID + 4, 19]]) p.box(x, y, x + 3, y + 3, CRATE)
  for (const x of [MID - 7, MID + 4]) p.box(x, 33, x + 3, 36, BARREL)
}

/**
 * A square sail seen from above: a thick band across the ship. The wind fills it from
 * behind, so its front edge bulges toward the bow. A pirate sail carries a skull.
 */
function paintSail(p, plan, { y, half, height, skull }) {
  const left = MID - half
  const right = MID + half
  const bottom = y + height
  p.flat(left - 1, bottom - 1, right + 1, bottom, ROPE) // the yard (pole) the sail hangs from
  p.shape(
    [[left, bottom - 1], [left + 1, y + 2], [left + 4, y + 1], [MID, y], [right - 4, y + 1], [right - 1, y + 2], [right, bottom - 1], [right - 1, bottom], [left + 1, bottom]],
    plan.look.sail,
  )
  if (skull) paintSkull(p, MID - 2, y + 1)
  else p.box(MID - 1, y + 2, MID + 1, y + 4, MAST) // the mast's top poking through the sail
}

/** A white skull five pixels across, its top toward the bow: round head, dark eyes, teeth. */
function paintSkull(p, x, y) {
  const SKULL = ['.###.', '#####', '#.#.#', '#####', '.#.#.']
  SKULL.forEach((row, dy) => {
    ;[...row].forEach((pixel, dx) => {
      if (pixel === '#') p.flat(x + dx, y + dy, x + dx + 1, y + dy + 1, BONE)
      else if (dy === 2) p.flat(x + dx, y + dy, x + dx + 1, y + dy + 1, SKULL_EYE)
    })
  })
}

/**
 * The skiff's slanted triangular (lateen) sail: a long yard running from the front of the
 * port side back across to starboard, with the black sail bellied out behind it and a skull.
 */
function paintLateenSail(p, plan) {
  p.shape([[17, 15], [32, 24], [31, 26], [19, 31], [17, 28]], plan.look.sail)
  p.shape([[16, 14], [18, 14], [33, 23], [32, 25]], { base: ROPE, light: ROPE, shade: ROPE, edge: ROPE }, { edge: false, flat: true })
  p.box(MID - 1, 21, MID + 1, 23, MAST)
  paintSkull(p, 19, 22)
}

/** One kind of ship sailing one way, outlined. */
function paintShip(plan, direction) {
  const p = new TurnedPainter(direction)
  paintHull(p, plan)
  paintDeck(p, plan)
  paintQuarterdeck(p, plan)
  if (plan.cargo) paintCargo(p, plan)
  paintCannons(p, plan)
  for (const sail of plan.sails ?? []) paintSail(p, plan, sail)
  if (plan.lateen) paintLateenSail(p, plan)
  p.canvas.outline()
  return p.canvas
}

/** Draws every kind of ship facing every way into public/art/naval/ships/. */
export function drawShipKinds() {
  for (const [kind, plan] of Object.entries(PLANS)) {
    for (const direction of Object.keys(TURNS)) savePicture(`ships/${kind}-${direction}`, paintShip(plan, direction))
  }
}
