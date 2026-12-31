/**
 * The pieces of Penelope that both of her sheets draw: her standing sheet (../penelope.mjs, used
 * everywhere outside battle) and her battle sheet (../penelope-battle.mjs, with the club twice her
 * height). Keeping them here means a change to her dress, hair or club shows on both.
 *
 * Every piece is drawn in a hero frame's own coordinates (48 x 48, x from the left, y from the top,
 * her feet on y = 45, see scripts/sprites/frame.mjs), so she stands exactly like the heroes. Her
 * battle sheet's frames are much bigger, so it draws through a `shifted` view of its canvas that
 * moves every pixel to where her hero frame sits inside the big one (see shifted below).
 */
import { Canvas, FRAME, bend, joints, unit } from '../../frame.mjs'
import { heroHeadDrawer } from '../../body.mjs'
import { around, eraseFace, shine, skullCap, strands } from '../../hair.mjs'
import { DRESS, GRIP_WRAP, HAIR, IRON, SHOES, SKIN, SPIKE, STOCKINGS, WHITE, WOOD } from './penelopeLook.mjs'

// ---------------------------------------------------------------------------
// Drawing in hero coordinates on a bigger canvas
// ---------------------------------------------------------------------------

/**
 * A view of `canvas` that draws everything `dx` pixels right and `dy` down. Object.create makes a
 * new object that borrows all of the canvas's shapes (ellipse, line...), and each shape ends up
 * calling `this.set`, so swapping set for one that shifts moves every shape at once.
 */
export const shifted = (canvas, dx, dy) => {
  const view = Object.create(canvas)
  view.set = (x, y, color) => canvas.set(x + dx, y + dy, color)
  return view
}

/** Copies every filled pixel of a small canvas onto another (or onto a shifted view of one). */
const stamp = (onto, small) => {
  small.pixels.forEach((line, y) => line.forEach((color, x) => color && onto.set(x, y, color)))
}

/** A colour a little darker, for the arm and leg further from us. */
const darker = (mat) => {
  return { ...mat, base: mat.shade, light: mat.base }
}

// ---------------------------------------------------------------------------
// Her head and hair
// ---------------------------------------------------------------------------

/** Her head: the heroes' woman's face (no eyes, like every hero), in her skin. */
export const drawHead = heroHeadDrawer('female', SKIN)

/** Spikes sticking up and back off the crown (points are offsets from the middle of her head; kept low enough to fit a hero frame). */
const TOP_SPIKES = [
  [[-8, -2], [-14, -3], [-9, -6]],
  [[-9, -5], [-13.5, -10], [-5, -8]],
  [[-6, -8], [-7.5, -11.5], [-1, -9]],
  [[-2, -9], [2, -11.5], [3, -8]],
  [[2, -9], [8, -11], [7, -5]],
]
/** Spikes falling down the back of her head to her shoulders: a short, spiky shag behind. */
const BACK_SPIKES = [
  [[-7, 0], [-13, 4], [-7, 4]],
  [[-8, 3], [-11.5, 9], [-5, 6]],
  [[-5, 5], [-6.5, 10.5], [-2, 7]],
]
/** Spiky bangs: sharp points hanging over her forehead. */
const BANGS = [[0, -7], [4, -9], [10, -5], [11, 0], [8.5, -4], [6, -4.5], [4.5, -4], [3, 0.5], [1.5, -4]]
/** The maid's headband across the top of her head, back to front, and the frilly bumps along it. */
const HEADBAND = [[-4, -8.5], [0, -9.5], [4, -9], [8, -6.5]]
const FRILLS = [[-3.5, -9.5], [-0.5, -10.5], [3, -10.4], [6.3, -8.8], [8.6, -6.8]]

/**
 * Her spiky red hair and white maid's headband, over her head. It's drawn on a frame of its own
 * first, because cutting the face back out of the hair wipes pixels, which would wipe her face too.
 */
export const drawHairOver = (canvas, pose) => {
  const hair = new Canvas(FRAME, FRAME)
  const [x, y] = joints(pose).head
  for (const spike of [...BACK_SPIKES, ...TOP_SPIKES]) hair.polygon(around(x, y, spike), HAIR)
  skullCap(hair, x, y, HAIR)
  eraseFace(hair, x, y)
  hair.polygon(around(x, y, BANGS), HAIR)
  strands(hair, x, y, HAIR, [[[-6, -8], [-10, -10.5]], [[-1, -9], [0, -11]], [[-7, -1], [-11, 3]]])
  shine(hair, x, y, HAIR, [[-4, -8], [-3, -8], [-3, -9]])
  drawHeadband(hair, x, y)
  stamp(canvas, hair)
}

/** The white headband: a band over the crown with a row of round frills along its top edge. */
const drawHeadband = (canvas, x, y) => {
  for (const [fx, fy] of around(x, y, FRILLS)) canvas.ellipse(fx, fy, 1.8, 1.5, WHITE, { edge: false })
  const band = around(x, y, HEADBAND)
  band.slice(1).forEach((point, i) => canvas.line(band[i], point, 2.2, WHITE, { edge: false }))
  // A thin dark line along the band's lower edge, so it reads as a separate piece over the hair.
  band.slice(1).forEach((point, i) => canvas.line([band[i][0], band[i][1] + 1.3], [point[0], point[1] + 1.3], 0.9, darker(WHITE), { edge: false }))
}

// ---------------------------------------------------------------------------
// Her maid dress: bodice, apron, skirt with a frilly hem
// ---------------------------------------------------------------------------

/**
 * Her body in the dress, from the shoulders to the hem: the dark bodice with a white collar and
 * the apron's bib on the front (she faces right, so the front is the right side), the white bow
 * of the apron's tie at the back of her waist, and the skirt flaring to the knee with a white
 * apron over its front and a frilly white petticoat peeking out under the hem.
 * `b` is how far she sinks (the pose's bob).
 */
export const drawDress = (canvas, b) => {
  canvas.rect(19, 23 + b, 28, 33 + b, DRESS)
  canvas.polygon([[18, 33 + b], [29, 33 + b], [32.5, 41 + b], [14.5, 41 + b]], DRESS)
  canvas.rect(15, 41 + b, 32, 41 + b, WHITE, { edge: false })
  canvas.dots(scallops(15, 32, 42 + b), WHITE.shade)
  canvas.polygon([[23, 33 + b], [29, 33 + b], [31.5, 40 + b], [23, 40 + b]], WHITE)
  canvas.rect(23, 26 + b, 28, 32 + b, WHITE)
  canvas.rect(19, 33 + b, 28, 33 + b, WHITE, { edge: false })
  canvas.rect(22, 23 + b, 27, 24 + b, WHITE, { edge: false })
  // The bow at the back of her waist: two little loops either side of a knot.
  canvas.polygon([[19, 32 + b], [15.5, 30 + b], [15.5, 35 + b]], WHITE)
  canvas.dots([[18, 33 + b]], WHITE.edge)
}

/** Every other pixel along a row, for the petticoat's little scalloped edge. */
const scallops = (fromX, toX, y) => {
  const points = []
  for (let x = fromX + 1; x <= toX - 1; x += 2) points.push([x, y])
  return points
}

/** A leg from under the skirt to the foot: a white stocking and a black shoe with a strap. */
export const drawLeg = (canvas, hip, foot, isBack) => {
  const knee = bend(hip, foot, [1, 0])
  const stocking = isBack ? darker(STOCKINGS) : STOCKINGS
  canvas.line(hip, knee, 4.2, stocking)
  canvas.line(knee, [foot[0], foot[1] - 2], 3.8, stocking)
  canvas.rect(foot[0] - 2, foot[1] - 2, foot[0] + 3, foot[1], isBack ? darker(SHOES) : SHOES)
}

/**
 * An arm from the shoulder to the hand: a puffy black short sleeve, the bare arm, and a white
 * cuff at the wrist. `palm` draws an open hand a little bigger (held out to stop someone: Bodyguard).
 */
export const drawArm = (canvas, shoulder, hand, { isBack = false, palm = false } = {}) => {
  const skin = isBack ? darker(SKIN) : SKIN
  const elbow = bend(shoulder, hand, [-1, 1])
  canvas.line(shoulder, elbow, 3.4, skin)
  canvas.line(elbow, hand, 3, skin)
  canvas.ellipse(shoulder[0], shoulder[1] + 1, 3.2, 2.8, isBack ? darker(DRESS) : DRESS)
  canvas.line(towards(hand, elbow, 1.5), towards(hand, elbow, 3), 3.4, WHITE, { edge: false })
  canvas.ellipse(hand[0], hand[1], palm ? 2.4 : 2, palm ? 2.6 : 2, skin, { edge: false })
}

/** The point `distance` pixels from `from` toward `to`. */
const towards = (from, to, distance) => {
  const d = unit([to[0] - from[0], to[1] - from[1]])
  return [from[0] + d[0] * distance, from[1] + d[1] * distance]
}

// ---------------------------------------------------------------------------
// The huge spiked club
// ---------------------------------------------------------------------------

/**
 * Her spiked club, held at `grip` (where her hand is) and pointing along `dir` from the handle
 * toward its head. `size` says how big it is (BATTLE_CLUB or STANDING_CLUB in penelopeLook.mjs).
 * Back to front: the leather-wrapped handle and its iron knob, the oak head swelling to a rounded
 * end, two dark iron bands, then steel spikes along both sides and studs down the middle.
 */
export const drawClub = (canvas, grip, dir, size) => {
  const along = clubAxis(grip, dir)
  const handleEnd = -size.grip
  const headStart = size.handle - size.grip
  const tip = size.length - size.grip
  const endRadius = size.endWidth / 2
  canvas.line(along(handleEnd), along(headStart + 1), size.handleWidth, GRIP_WRAP)
  canvas.ellipse(...along(handleEnd), size.handleWidth * 0.45, size.handleWidth * 0.45, IRON, { edge: false })
  const neck = tip - endRadius
  canvas.polygon([along(headStart, -size.startWidth / 2), along(neck, -endRadius), along(neck, endRadius), along(headStart, size.startWidth / 2)], WOOD)
  canvas.ellipse(...along(neck), endRadius, endRadius, WOOD)
  const widthAt = (t) => size.startWidth + ((size.endWidth - size.startWidth) * Math.min(1, (t - headStart) / (neck - headStart)))
  for (const t of [headStart + 1, neck - endRadius * 0.4]) drawBand(canvas, along, t, widthAt(t) / 2 + 0.6)
  drawSpikes(canvas, along, size, headStart, tip, widthAt)
}

/**
 * The club's own measuring line: along(t, s) is the point `t` pixels up the club from her hand
 * (minus is toward the handle's end) and `s` pixels out to one side (minus is the other side).
 */
const clubAxis = (grip, dir) => {
  const d = unit(dir)
  // "Out to the side" is a quarter turn round from the way the club points.
  const side = [-d[1], d[0]]
  return (t, s = 0) => [grip[0] + d[0] * t + side[0] * s, grip[1] + d[1] * t + side[1] * s]
}

/** A dark iron band wrapped round the club at `t`, `half` pixels out to each side. */
const drawBand = (canvas, along, t, half) => {
  canvas.line(along(t, -half), along(t, half), 1.6, IRON, { edge: false })
}

/**
 * Steel spikes all down the head: a little triangle sticking out of each side every `spacing`
 * pixels (the two sides staggered), one out of the very tip, and a stud between them down the middle.
 */
const drawSpikes = (canvas, along, size, headStart, tip, widthAt) => {
  for (let t = headStart + 4, n = 0; t < tip - 1; t += size.spacing / 2, n++) {
    const side = n % 2 === 0 ? 1 : -1
    const edge = (widthAt(t) / 2) * side
    canvas.polygon([along(t - 1.3, edge), along(t, edge + size.spike * side), along(t + 1.3, edge)], SPIKE, { edge: false })
    if (n % 2 === 1) canvas.dots([along(t, 0).map(Math.round)], SPIKE.light)
  }
  canvas.polygon([along(tip - 1.2, -1.2), along(tip + size.spike, 0), along(tip - 1.2, 1.2)], SPIKE, { edge: false })
}

// ---------------------------------------------------------------------------
// The whole of her
// ---------------------------------------------------------------------------

/**
 * One frame of her in `pose` (see penelopePoses.mjs), with her club at `size`. Back to front:
 * a club swung or planted behind her, her legs, her back arm, her dress, her front arm when it's
 * raised behind her head, her head and hair, a club on her shoulder or swung down in front of her,
 * and last her front arm (so her hand closes over the handle).
 */
export const drawPenelope = (canvas, pose, size) => {
  const j = joints(pose)
  const club = () => drawClub(canvas, clubGrip(pose, size), pose.club.dir, size)
  const frontArm = () => drawArm(canvas, j.frontShoulder, pose.front, { palm: pose.palm })
  if (pose.club.layer === 'back') club()
  drawLeg(canvas, j.backHip, pose.feet[1], true)
  drawLeg(canvas, j.frontHip, pose.feet[0], false)
  drawArm(canvas, j.backShoulder, pose.back, { isBack: true })
  drawDress(canvas, pose.bob)
  if (pose.raised) frontArm()
  drawHead(canvas, j.head)
  drawHairOver(canvas, pose)
  if (pose.club.layer === 'front') club()
  if (!pose.raised) frontArm()
}

/** Where the club is held: in her front hand, or, planted, the grip's height up from the end of its handle on the ground. */
const clubGrip = (pose, size) => {
  const { base, dir } = pose.club
  if (!base) return pose.front
  const d = unit(dir)
  return [base[0] + d[0] * size.grip, base[1] + d[1] * size.grip]
}
