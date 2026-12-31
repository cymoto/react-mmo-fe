/**
 * A brown horse for a mounted battle sheet (like Noelani's, ../noelani-mounted.mjs), facing right
 * in a 64 x 64 frame, hooves standing on y = 61 (the ground line is y = 62, two pixels above the
 * bottom, the same gap as the 48 x 48 hero frames).
 *
 * How it's drawn:
 * - Every part of the body (rump, barrel, chest, neck, head, tail) is written where it sits when
 *   the horse stands still. A pose then moves the whole body at once with `place` (see bodyPlacer):
 *   it can tilt the body up round a pivot (rearing), squeeze it a little front to back (turning
 *   slightly away from us, so it looks shorter), and slide it.
 *   The Canvas only draws ellipses that sit straight, so tilted ones are drawn as polygons
 *   (`oval` below walks round the ellipse and gives its corners).
 * - Each leg runs from a point on the body (moved with it) down to its hoof. A hoof in a pose is
 *   either on the ground (frame pixels, it stays put while the body rears) or `lifted` (written in
 *   standing body pixels, so it tilts up with the body, like front legs pawing the air).
 * - The legs on the far side are drawn first and darker, so the near ones cover them.
 *
 * drawHorse hands back where its saddle and mouth ended up, so the rider can sit in the saddle
 * and the reins can reach the bit.
 */
import { material } from '../../frame.mjs'

/** The brown coat (a guess at "brown": a warm bay brown), and its darker side for the far legs. */
export const COAT = material('#8b5a2b')
const FAR_COAT = { ...COAT, base: COAT.shade, light: COAT.base }
/** The dark mane and tail, and the darker nose. */
const MANE = material('#3b2416')
const NOSE = material('#5e3a1c')
/** Dark hooves and the leather saddle and bridle. */
const HOOF = material('#2b2633')
const LEATHER = material('#4a3226')
/** The saddle blanket: a deep teal (the game's colour) with gold trim (guesses). */
const BLANKET = material('#1e5a55')
const TRIM = '#e2b848'

/** Where the hooves stand when the horse is still, and where each leg joins the body. */
const STANDING = {
  nearFore: { top: [40, 44], hoof: [41, 61] },
  farFore: { top: [37, 44], hoof: [37, 61] },
  nearHind: { top: [22, 43], hoof: [21, 61] },
  farHind: { top: [25, 43], hoof: [25, 61] },
}

/** The seat of the saddle (where a rider's hips go) and the bit in the mouth, when standing still. */
export const SADDLE = [30, 34]
const MOUTH = [56, 32]

/**
 * A pose of the horse (every field can be left out):
 * - tilt: degrees the body rears up round `pivot` (0 = standing level).
 * - pivot: the point the body tilts round, in frame pixels (the hind legs when rearing).
 * - squeeze: how much shorter it looks front to back, 0 to 1 (0.1 = turned a little away from us).
 * - shift: [x, y] pixels the whole body slides (up when it springs in a trot).
 * - breath: 0 or 1, the barrel swelling a pixel as it breathes in.
 * - tail: how far the tail's end swings, in pixels (left is negative).
 * - nod: how far the head dips, in pixels.
 * - legs: per leg (nearFore, farFore, nearHind, farHind), { hoof: [x, y], lifted, knee: [x, y] }
 *   where knee pushes the knee or hock out (forward is +x). Left out, a leg stands as STANDING.
 */
export const drawHorse = (canvas, pose = {}) => {
  const place = bodyPlacer(pose)
  drawLeg(canvas, place, pose, 'farHind', FAR_COAT)
  drawLeg(canvas, place, pose, 'farFore', FAR_COAT)
  drawTail(canvas, place, pose.tail ?? 0)
  drawBody(canvas, place, pose.breath ?? 0)
  drawSaddle(canvas, place)
  drawLeg(canvas, place, pose, 'nearHind', COAT)
  drawLeg(canvas, place, pose, 'nearFore', COAT)
  drawNeckAndHead(canvas, place, pose.nod ?? 0)
  return { saddle: place(SADDLE), mouth: place([MOUTH[0], MOUTH[1] + (pose.nod ?? 0)]) }
}

// ---------------------------------------------------------------------------
// Moving the body
// ---------------------------------------------------------------------------

/**
 * A function that takes a point of the standing horse and gives where it is in this pose:
 * squeezed toward the pivot, tilted round it, then slid. Pixels go down as y grows, so tilting
 * the front up means turning the other way from the maths books' angles.
 */
const bodyPlacer = ({ tilt = 0, pivot = [22, 46], squeeze = 0, shift = [0, 0] }) => {
  const angle = (tilt * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return ([x, y]) => {
    const dx = (x - pivot[0]) * (1 - squeeze)
    const dy = y - pivot[1]
    return [pivot[0] + dx * cos + dy * sin + shift[0], pivot[1] - dx * sin + dy * cos + shift[1]]
  }
}

/** The corners of an ellipse (centre cx, cy and half-sizes rx, ry), placed: a polygon the Canvas can draw tilted. */
const oval = (place, cx, cy, rx, ry, corners = 20) => {
  return Array.from({ length: corners }, (_, i) => {
    const turn = (i / corners) * 2 * Math.PI
    return place([cx + Math.cos(turn) * rx, cy + Math.sin(turn) * ry])
  })
}

/** A list of standing-horse points, placed. */
const placeAll = (place, points) => {
  return points.map(place)
}

// ---------------------------------------------------------------------------
// The parts
// ---------------------------------------------------------------------------

/** The body: the round rump at the back, the barrel in the middle (swelling as it breathes), the chest at the front. */
const drawBody = (canvas, place, breath) => {
  canvas.polygon(oval(place, 20.5, 40, 8, 7), COAT)
  canvas.polygon(oval(place, 30, 41, 12, 6.5 + breath * 0.6), COAT)
  canvas.polygon(oval(place, 39, 40.5, 6, 6.5), COAT)
}

/**
 * The neck rising from the chest, the dark mane down its top with a forelock between the ears,
 * then the head: the cheek, the long face down to the darker nose, an ear and an eye.
 * `nod` dips the head a pixel or so (breathing, the trot).
 */
const drawNeckAndHead = (canvas, place, nod) => {
  const down = (points) => points.map(([x, y]) => [x, y + nod])
  canvas.polygon(placeAll(place, [[35, 37], [41, 31], [46, 24 + nod], [51, 25 + nod], [46, 34], [43, 41]]), COAT)
  canvas.polygon(placeAll(place, down([[47, 20], [48.5, 16.5], [50.5, 20.5]])), COAT)
  canvas.polygon(oval(place, 50.5, 26 + nod, 4, 3.6), COAT)
  canvas.polygon(placeAll(place, down([[48, 24], [53, 22.5], [58.5, 29], [56.5, 33], [53, 31]])), COAT)
  canvas.polygon(oval(place, 56.3, 31.3 + nod, 2.4, 2.1), NOSE, { edge: false })
  canvas.polygon(placeAll(place, [[34, 35], [37, 31], [41, 27], [45, 21 + nod], [48.5, 20.5 + nod], [46.5, 24 + nod], [42.5, 29], [38, 34.5]]), MANE)
  drawBridle(canvas, place, nod)
  canvas.dots([place([51.5, 24.5 + nod]).map(Math.round)], '#1b1f2a')
}

/** The bridle: a dark strap round the nose and one up the cheek to behind the ear. */
const drawBridle = (canvas, place, nod) => {
  canvas.line(place([53.5, 28.5 + nod]), place([55.5, 32.8 + nod]), 1, LEATHER, { edge: false })
  canvas.line(place([49, 24 + nod]), place([53.5, 28.5 + nod]), 1, LEATHER, { edge: false })
}

/**
 * The tail: thick at the root on top of the rump, falling down behind the hind legs and thinning
 * to a point. `swing` moves its end left or right (the swish).
 */
const drawTail = (canvas, place, swing) => {
  const root = place([14.5, 35.5])
  const middle = place([11 + swing * 0.4, 43])
  const end = [middle[0] + swing * 0.6 - 0.5, Math.min(middle[1] + 10, 58)]
  canvas.line(root, middle, 4.5, MANE)
  canvas.line(middle, end, 3.5, MANE)
  canvas.line([end[0] - 0.5, end[1] - 1], [end[0] - 1, end[1] + 2], 2, MANE)
}

/** The saddle blanket hanging down the side, the leather saddle on top with its raised back (the cantle), and a stirrup strap. */
const drawSaddle = (canvas, place) => {
  canvas.polygon(placeAll(place, [[22.5, 33.5], [36, 33.5], [35.5, 43], [23, 43]]), BLANKET)
  canvas.line(place([23, 43]), place([35.5, 43]), 1, { ...BLANKET, base: TRIM, edge: TRIM }, { edge: false })
  canvas.polygon(placeAll(place, [[25.5, 31], [27.5, 32.5], [33, 33], [35, 31.5], [35, 34.5], [26, 35]]), LEATHER)
  canvas.line(place([31, 35]), place([31, 42]), 1, LEATHER, { edge: false })
}

/** One leg, from where it joins the body down to its hoof. Fore knees bend forward, hind hocks bend back. */
const drawLeg = (canvas, place, pose, name, coat) => {
  const leg = { ...STANDING[name], ...(pose.legs?.[name] ?? {}) }
  const top = place(leg.top)
  const hoof = leg.lifted ? place(leg.hoof) : leg.hoof
  const isHind = name.endsWith('Hind')
  const joint = kneeOf(top, hoof, isHind, leg.knee ?? [0, 0])
  canvas.line(top, joint, isHind ? 5 : 4, coat)
  canvas.line(joint, hoof, 2.6, coat)
  drawHoof(canvas, hoof)
}

/**
 * The knee (fore leg) or hock (hind leg): a little below halfway down, pushed forward for a
 * knee and back for a hock, the way a horse's legs bend, plus the pose's own push.
 */
const kneeOf = (top, hoof, isHind, push) => {
  const along = isHind ? 0.55 : 0.5
  const out = isHind ? -2 : 0.5
  return [top[0] + (hoof[0] - top[0]) * along + out + push[0], top[1] + (hoof[1] - top[1]) * along + push[1]]
}

/** A dark hoof just above where the leg ends. */
const drawHoof = (canvas, [x, y]) => {
  canvas.rect(Math.round(x) - 1, Math.round(y) - 1, Math.round(x) + 1, Math.round(y), HOOF, { edge: false })
}
