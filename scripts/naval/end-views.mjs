/**
 * Paints a ship seen from behind or from the front, used by draw-ship-kinds.mjs:
 * - "up": the ship sails UP the screen, away from us, so we see its stern (the flat back
 *   end, the transom) and its deck stretching away to the bow at the top.
 * - "down": the ship sails DOWN the screen, toward us, so we see its pointed bow coming at
 *   us and its deck stretching back to the raised stern at the top.
 *
 * Same 3/4 view, size and footprint as the side pictures: 48 wide x 72 tall, the bottom 48 x 48
 * is the ship's own tile (the hull and its waterline foam on the plan's water row), and the masts
 * and sails stick up into the top 24 rows, over the tile above, to the same rows as in the side
 * picture. The ship lies along the picture's middle column (x = 24).
 *
 * Seen end on, the ship's length points away from us, so it looks short (foreshortened):
 * LENGTH_SQUASH says how much shorter. The sails are seen flat on, wide across the ship, the
 * near mast's sails drawn last so they hide the lower part of the far masts' sails, and the
 * cannons poke out of both sides of the hull.
 *
 * It reads the same plan (the object of numbers in draw-ship-kinds.mjs) as the side picture,
 * so each kind keeps its colours, masts, sails, stripe, skulls, cargo and lanterns.
 */
import { material } from '../pixel-canvas.mjs'
import { SIDE_WIDTH, SidePainter, flatColour } from './side-painter.mjs'

// ---------------------------------------------------------------------------
// Numbers for the end-on view (pixels in the 48 x 72 picture)
// ---------------------------------------------------------------------------

/** The middle column: the ship's keel runs along it. */
const MID = SIDE_WIDTH / 2

/** How much shorter the deck looks end on than the ship is long from the side (0.5 = half). */
const LENGTH_SQUASH = 0.5

/** How tall the stern (or bow) face looks, as a share of the side picture's rail-to-water height. */
const FACE_SQUASH = 0.8

/** How much wider a sail looks flat on than its half width in the side plan. */
const SAIL_SPREAD = 1.4

/** The widest a sail may be from the middle, so it stays inside the picture with its outline. */
const MAX_SAIL_HALF = 21

/** How wide each kind's hull is from the middle to one side (its beam), in pixels. */
const HALF_BEAM = { transport: 13, escort: 10, 'ship-of-the-line': 14, skiff: 7, skirmisher: 10, raider: 12 }

// ---------------------------------------------------------------------------
// Colours (the same as the side pictures)
// ---------------------------------------------------------------------------

const CANNON = material('#3a3f4b')
const MAST = material('#5a3a20')
const ROPE = '#8c7a5b'
const CRATE = material('#d2a05a')
const BARREL = material('#7a4628')
const HOOP = '#4a4f5a'
const GRATE = '#5c3f24'
const LANTERN = '#ffd34d'
const BONE = '#ece6d6'
const SKULL_EYE = '#15121e'
const FOAM = '#eef8fa'
const FOAM_SHADE = '#9fd0d8'
const RUDDER = '#2a1c12'

// ---------------------------------------------------------------------------
// Where the parts are
// ---------------------------------------------------------------------------

/**
 * The rows of the ship's outline end on, for one plan:
 * - face: how tall the stern (up) or bow (down) face below the deck is,
 * - near: the row of the deck's near edge (where the face meets the deck),
 * - far: the row of the deck's far end (the bow tip going up, the stern going down),
 * - wide: the row where the deck is widest (it narrows toward the bow from there),
 * - castle: how many rows of the raised back deck show.
 */
const endRows = (plan, view) => {
  const face = Math.round((plan.water - plan.rail) * FACE_SQUASH) + plan.castle.rise
  const near = plan.water - face
  const length = Math.round((plan.bow - plan.stern) * LENGTH_SQUASH)
  const far = near - length
  const wide = view === 'up' ? far + Math.round(length * 0.4) : near - Math.round(length * 0.35)
  const castle = Math.max(2, Math.round(plan.castle.length * LENGTH_SQUASH))
  return { face, near, far, wide, length, castle }
}

/** How far a column of the side plan (0 = stern, 1 = bow) is along the deck, as a row in the end-on picture. */
const deckRowAt = (plan, rows, view, sideX) => {
  const along = (sideX - plan.stern) / (plan.bow - plan.stern) // 0 at the stern, 1 at the bow
  const awayFromUs = view === 'up' ? along : 1 - along // the bow is far when sailing up, near when sailing down
  return Math.round(rows.near - awayFromUs * rows.length)
}

/** How near a side-plan column is to us, 0 (the far end) to 1 (the near end). */
const nearness = (plan, view, sideX) => {
  const along = (sideX - plan.stern) / (plan.bow - plan.stern)
  return view === 'up' ? 1 - along : along
}

// ---------------------------------------------------------------------------
// The hull and deck
// ---------------------------------------------------------------------------

/** The hull's outline from above: pointed at the bow, square at the stern, with the face below its near edge. */
const hullPoints = (plan, rows, half, view) => {
  const { near, far, wide } = rows
  const tip = plan.blunt ? 4 : 1 // a blunt bow is rounded, so its tip is wide
  if (view === 'up') {
    return [[MID - tip, far], [MID + tip, far], [MID + half, wide], [MID + half, near], [MID + half - 2, plan.water], [MID - half + 2, plan.water], [MID - half, near], [MID - half, wide]]
  }
  // Sailing down: the bow's face is a V from the deck's sides down to the keel at the waterline.
  const keel = plan.blunt ? 4 : 1
  return [[MID - half, far], [MID + half, far], [MID + half, wide], [MID + half - 2, near], [MID + keel, plan.water], [MID - keel, plan.water], [MID - half + 2, near], [MID - half, wide]]
}

/** The deck: the hull's top, one pixel in from its sides (that pixel is the rail), with plank seams running along it. */
const deckPoints = (plan, rows, half, view) => {
  const { near, far, wide } = rows
  const tip = plan.blunt ? 3 : 0
  if (view === 'up') return [[MID - tip, far + 1], [MID + tip + 1, far + 1], [MID + half - 1, wide], [MID + half - 1, near], [MID - half + 2, near], [MID - half + 2, wide]]
  return [[MID - half + 2, far + 1], [MID + half - 1, far + 1], [MID + half - 1, wide], [MID + tip + 1, near], [MID - tip, near], [MID - half + 2, wide]]
}

/** The hull, its deck and the plank seams. */
const paintHullAndDeck = (p, plan, rows, half, view) => {
  const { look } = plan
  p.shape(hullPoints(plan, rows, half, view), look.hull)
  p.shape(deckPoints(plan, rows, half, view), look.deck, { edge: false })
  for (let x = MID - half + 5; x < MID + half - 2; x += 3) p.flat(x, rows.far + 3, x + 1, rows.near, look.seam)
  // Plank seams across the face below the deck, and the painted stripe if the plan has one.
  const seam = { base: look.hull.shade, light: look.hull.base, shade: look.hull.shade, edge: look.hull.edge }
  for (let y = rows.near + 3; y < plan.water - 1; y += 3) p.recolorRows(y, y + 1, look.hull, seam)
  if (plan.stripe) {
    const [from, to] = plan.stripe.rows
    p.recolorRows(rows.near + from, rows.near + to, look.hull, plan.stripe.colour)
  }
  p.flat(MID - half + 1, rows.near, MID + half, rows.near + 1, look.rail) // the rail along the face's top edge
}

/** The raised back deck: at the near end sailing up, at the far end sailing down, with a dark step where it rises. */
const paintCastle = (p, plan, rows, half, view) => {
  const { look } = plan
  if (view === 'up') {
    p.box(MID - half + 1, rows.near - rows.castle, MID + half, rows.near, look.quarterdeck, { edge: false })
    p.flat(MID - half + 1, rows.near - rows.castle, MID + half, rows.near - rows.castle + 1, look.hull.shade)
    return
  }
  const top = rows.far + 1 - plan.castle.rise
  p.box(MID - half, top, MID + half + 1, rows.far + rows.castle, look.quarterdeck)
  p.flat(MID - half + 1, rows.far + rows.castle - 1, MID + half, rows.far + rows.castle, look.hull.shade) // the step down to the main deck
}

/** The stern's face (sailing up): the rudder down its middle, and lit windows and two lanterns on the Ship of the Line. */
const paintStern = (p, plan, rows) => {
  p.flat(MID - 1, rows.near + 2, MID + 1, plan.water, RUDDER)
  if (!plan.lanterns) return
  for (let x = MID - 9; x <= MID + 7; x += 4) if (Math.abs(x + 1 - MID) > 2) p.flat(x, rows.near + 2, x + 2, rows.near + 4, LANTERN)
  for (const x of [MID - 12, MID + 11]) {
    p.box(x, rows.near - rows.castle - 4, x + 1, rows.near - rows.castle, MAST, { edge: false })
    p.flat(x - 1, rows.near - rows.castle - 6, x + 2, rows.near - rows.castle - 3, LANTERN)
  }
}

/**
 * The cannons poking out of both sides of the hull, one muzzle each side per port. Each gun
 * deck's muzzles are spread along the straight part of the side; a second gun deck sits between
 * the first one's, so the Ship of the Line shows a double row.
 */
const paintCannons = (p, plan, rows, half, view) => {
  const [from, to] = view === 'up' ? [rows.wide + 1, rows.near - 1] : [rows.far + rows.castle, rows.wide]
  plan.gunDecks.forEach(({ ports }, deck) => {
    for (let i = 0; i < ports; i++) {
      const y = Math.round(from + ((to - from) * (i + 0.5 + deck * 0.5)) / ports)
      p.flat(MID - half - 2, y, MID - half, y + 1, CANNON.base)
      p.flat(MID + half + 1, y, MID + half + 3, y + 1, CANNON.base)
    }
  })
}

/** The transport's open deck near us: crates and barrels sailing up (the stern is near), a cargo hatch sailing down (the bow is near). */
const paintCargo = (p, plan, rows, half, view) => {
  if (view === 'up') {
    const floor = rows.near - rows.castle
    paintCrate(p, MID - half + 3, floor - 7, 6)
    paintCrate(p, MID + half - 9, floor - 6, 5)
    paintBarrel(p, MID - 3, floor - 6)
    return
  }
  for (let y = rows.wide + 1; y < rows.near - 2; y += 2) p.flat(MID - 4, y, MID + 4, y + 1, GRATE)
}

/** A wooden crate `size` pixels across, its top-left corner at (x, y), with a plank across it. */
const paintCrate = (p, x, y, size) => {
  p.box(x, y, x + size, y + size, CRATE)
  p.flat(x + 1, y + Math.floor(size / 2), x + size - 1, y + Math.floor(size / 2) + 1, CRATE.shade)
}

/** A barrel seen from a little above: a round lid and body with an iron hoop. */
const paintBarrel = (p, x, y) => {
  p.shape([[x + 1, y], [x + 5, y], [x + 6, y + 2], [x + 6, y + 5], [x + 5, y + 6], [x + 1, y + 6], [x, y + 5], [x, y + 2]], BARREL)
  p.flat(x + 1, y + 1, x + 5, y + 2, BARREL.light)
  p.flat(x, y + 4, x + 6, y + 5, HOOP)
}

// ---------------------------------------------------------------------------
// Masts and sails
// ---------------------------------------------------------------------------

/** The masts in the order to draw them: the far ones first, so the near ones cover them. */
const farToNear = (plan, view) => [...plan.masts].sort((a, b) => nearness(plan, view, a.x) - nearness(plan, view, b.x))

/**
 * One sail of a mast, moved from the side plan's rows onto this mast: the side plan's mast runs
 * from its top row to the deck, and so does this one, only its foot is higher up when it is far.
 */
const sailRows = (sail, mast, sideFoot, foot) => {
  const squeeze = (row) => Math.round(mast.top + ((row - mast.top) * (foot - mast.top)) / (sideFoot - mast.top))
  return { top: squeeze(sail.top), bottom: squeeze(sail.bottom) }
}

/** How wide a sail looks flat on: wider than in the side plan, a little narrower when far. */
const sailHalf = (sail, near) => Math.min(MAX_SAIL_HALF, Math.round(sail.half * SAIL_SPREAD * (0.82 + 0.18 * near)))

/**
 * A square sail seen flat on, hanging from its yard. Sailing down it bellies toward us, so its
 * sides bulge out; sailing up we see its back, hollow, with a darker fold down the middle.
 */
const paintFlatSail = (p, plan, view, { top, bottom, half, skull }) => {
  const height = bottom - top
  const bulge = view === 'down' ? 2 : 1
  p.shape(
    [[MID - half, top + 1], [MID + half + 1, top + 1], [MID + half + 1 + bulge, top + height * 0.5], [MID + half, bottom], [MID - half + 1, bottom], [MID - half - bulge, top + height * 0.5]],
    plan.look.sail,
  )
  if (view === 'up') p.flat(MID, top + 2, MID + 1, bottom - 1, plan.look.sail.shade)
  p.flat(MID - half - 1, top, MID + half + 2, top + 1, ROPE) // the yard
  if (skull) paintSkull(p, MID - 2, top + Math.floor(height / 2) - 2)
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

/** True when a pirate plan paints a skull on one of its square sails. */
const hasSkull = (plan) => plan.masts.some((mast) => mast.sails.some((sail) => sail.skull))

/**
 * One mast with its sails: the pole from its deck row up to the side plan's top row, then the sails
 * over it. End on, the near mast hides the others' lower sails, so a pirate's skull goes on the
 * near mast's lowest (biggest) sail, where it always shows.
 */
const paintMastAndSails = (p, plan, rows, view, mast, nearest) => {
  const sideFoot = plan.rail - Math.floor(plan.deck / 2)
  const foot = deckRowAt(plan, rows, view, mast.x)
  const near = nearness(plan, view, mast.x)
  p.box(MID - 1, mast.top, MID + 1, foot, MAST, { edge: false })
  mast.sails.forEach((sail, i) => {
    const skull = nearest && hasSkull(plan) && i === mast.sails.length - 1
    paintFlatSail(p, plan, view, { ...sailRows(sail, mast, sideFoot, foot), half: sailHalf(sail, near), skull })
  })
}

/** A small pennant flying from the top of the tallest mast, streaming off to the right. */
const paintPennant = (p, plan) => {
  const tallest = plan.masts.reduce((best, mast) => (mast.top < best.top ? mast : best))
  p.shape([[MID + 1, tallest.top], [MID + 7, tallest.top + 1], [MID + 1, tallest.top + 3]], plan.look.sail)
}

/**
 * The skiff's slanted triangular (lateen) sail end on: its long yard leans across the mast and
 * the black sail hangs from it, bellied out to one side by the wind, with its skull.
 */
const paintLateenEnd = (p, plan, rows, view) => {
  const { mastX, aft, fore } = plan.lateen
  const foot = deckRowAt(plan, rows, view, mastX)
  const lean = view === 'up' ? 1 : -1 // which way the sail bellies, as the wind fills it
  const high = [MID - 5 * lean, aft[1]]
  const low = [MID + 6 * lean, Math.min(fore[1], foot) - 6]
  const belly = [MID - 11 * lean, foot - 4]
  p.box(MID - 1, aft[1] + 6, MID + 1, foot, MAST, { edge: false })
  p.shape([high, low, belly], plan.look.sail)
  p.line(high, low, 1.5, flatColour(ROPE), { edge: false, flat: true })
  paintSkull(p, Math.round((high[0] + low[0] + belly[0]) / 3) - 2, Math.round((high[1] + low[1] + belly[1]) / 3) - 2)
}

/** The bowsprit: a pole out of the bow, pointing away up the picture (up) or at us, down over the bow (down). */
const paintBowsprit = (p, plan, rows, view) => {
  if (view === 'up') p.line([MID + 0.5, rows.far + 2], [MID + 0.5, rows.far - 6], 2, MAST, { edge: false })
  else p.line([MID + 0.5, rows.near - 2], [MID + 0.5, rows.near + 5], 2, MAST, { edge: false })
}

/** The jib: a slim triangular sail from the bowsprit up to the front mast, on the far side of the masts sailing up and the near side sailing down. */
const paintJib = (p, plan, rows, view) => {
  const fore = plan.masts.reduce((front, mast) => (mast.x > front.x ? mast : front))
  if (view === 'up') {
    p.shape([[MID, fore.top + 3], [MID + 1, rows.far - 5], [MID + 6, rows.far - 2]], plan.look.sail)
    return
  }
  p.shape([[MID + 1, fore.top + 12], [MID + 1, rows.near + 3], [MID + 6, rows.near - 6]], plan.look.sail)
}

// ---------------------------------------------------------------------------
// The water
// ---------------------------------------------------------------------------

/** Sailing up: the white wake churned up behind the stern. Sailing down: the bow wave curling off both sides of the bow. */
const paintFoamEnd = (p, plan, half, view) => {
  const { canvas } = p
  const y = plan.water
  if (view === 'up') {
    for (let x = MID - half + 2; x < MID + half - 1; x++) canvas.set(x, y, x % 3 === 0 ? FOAM_SHADE : FOAM)
    for (const [dx, dy] of [[-2, 1], [1, 1], [3, 1], [-4, 2], [0, 2], [4, 2], [-1, 3], [2, 3]]) canvas.set(MID + dx, y + dy, dy === 3 ? FOAM_SHADE : FOAM)
    return
  }
  for (let dx = 0; dx <= half; dx++) {
    const row = y - Math.floor(dx / 3)
    canvas.set(MID - 1 - dx, row, dx % 3 === 0 ? FOAM_SHADE : FOAM)
    canvas.set(MID + dx, row, dx % 3 === 0 ? FOAM_SHADE : FOAM)
  }
  for (const dx of [-3, -1, 1, 3]) canvas.set(MID + dx, y + 1, FOAM)
}

// ---------------------------------------------------------------------------
// The whole picture
// ---------------------------------------------------------------------------

/** One kind of ship sailing up (stern to us) or down (bow to us), outlined, with its foam. Far things first, near things last. */
export const paintShipEnd = (kind, plan, view) => {
  const p = new SidePainter()
  const half = HALF_BEAM[kind]
  const rows = endRows(plan, view)
  if (view === 'up' && plan.bowsprit) paintBowsprit(p, plan, rows, view)
  if (view === 'up' && plan.jib) paintJib(p, plan, rows, view)
  paintHullAndDeck(p, plan, rows, half, view)
  paintCastle(p, plan, rows, half, view)
  if (plan.cargo) paintCargo(p, plan, rows, half, view)
  paintCannons(p, plan, rows, half, view)
  if (view === 'up') paintStern(p, plan, rows)
  const masts = farToNear(plan, view)
  masts.forEach((mast, i) => paintMastAndSails(p, plan, rows, view, mast, i === masts.length - 1))
  if (plan.masts.length > 0) paintPennant(p, plan)
  if (plan.lateen) paintLateenEnd(p, plan, rows, view)
  if (view === 'down' && plan.bowsprit) paintBowsprit(p, plan, rows, view)
  if (view === 'down' && plan.jib) paintJib(p, plan, rows, view)
  p.canvas.outline()
  paintFoamEnd(p, plan, half, view)
  return p.canvas
}
