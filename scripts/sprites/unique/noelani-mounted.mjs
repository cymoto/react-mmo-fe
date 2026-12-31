/**
 * Noelani's mounted battle sheet (unique/noelani-mounted.png). n: "in battle she should be riding
 * a brown horse", and "for her shooting animation the horse should rear up and turn left slightly
 * and then she fires her pistol". Everywhere outside battle she keeps her standing sheet
 * (./noelani.mjs); src/config/uniqueHeroes.ts names this sheet as her `battleSheet`.
 *
 * It's bigger than a hero sheet, to fit a horse: 4 frames of 64 x 64 across (FRAME below), one row
 * per animation (ROWS below), facing right, with the hooves standing on y = 61 (the ground line is
 * y = 62, two pixels above the bottom like the heroes'). The game draws a 64-pixel frame a third
 * bigger than a hero's 48 and stands it on the same spot (bottom middle), so her pixels are the
 * same size as everyone else's and the horse pokes out over the tiles round hers.
 *
 * The rows:
 * - idle: the horse breathes (its barrel swells, its head dips) and swishes its tail; she sits
 *   with the reins and a pistol in her front hand, the other pistol low in her back hand.
 * - walk: a trot, the legs moving in diagonal pairs, the horse springing up a pixel as each pair
 *   pushes off and her bobbing in the saddle.
 * - shoot: the horse rears up and turns a little to its left (away from us, so it looks a little
 *   shorter front to back), she swaps the reins to her back hand and raises her front pistol,
 *   fires (frame 3, the muzzle flash and the kick), then the horse comes back down.
 * There's no swing or cast row: she never swings a weapon or casts. A row this sheet doesn't have
 * shows its first row (idle).
 *
 * Her look comes from the same parts as her standing sheet (parts/noelaniParts.mjs, her hair in
 * parts/noelaniHair.mjs), and the horse from parts/brownHorse.mjs.
 *
 * scripts/draw-sprite-sheets.mjs finds this file by itself: a unique module that exports its own
 * `frame` and `rows` is a battle sheet, drawn at that size with those rows, and listed in
 * layout.json under battleSheets.
 */
import { Canvas, joints } from '../frame.mjs'
import { heroHeadDrawer } from '../body.mjs'
import { drawHorse } from './parts/brownHorse.mjs'
import { darker, drawArm, drawBody, drawHairOver, drawPistol } from './parts/noelaniParts.mjs'
import { PANTS, SHOES, SKIN } from './parts/noelaniLook.mjs'

export const id = 'noelani-mounted'

/** Every frame is this many pixels wide and tall (a hero's is 48). */
export const frame = 64

/** Where her hips sit on her own 48 x 48 hero frame; they go on the horse's saddle. */
const HIPS = [24, 35]

/** Her hands while she rides: the front one on the reins at the withers, the back one low at her hip. */
const REINS_HAND = [31, 31]
const LOW_HAND = [21, 32]
/** The reins: one dark leather line from her hand to the bit. */
const REINS = { base: '#3a2418', light: '#3a2418', shade: '#3a2418', edge: '#3a2418' }
/** The way a pistol points while she rides: low and forward, ready. */
const LOW_READY = [0.8, 0.6]

/** The four legs in a trot: one diagonal pair (near fore and far hind) reaching forward, lifted, the other pushing back. */
const TROT_A = {
  nearFore: { hoof: [46, 56], lifted: true, knee: [2, -1] },
  farHind: { hoof: [28, 59] },
  nearHind: { hoof: [17, 61] },
  farFore: { hoof: [34, 61] },
}
/** Halfway through a stride: every hoof under the horse, one pair just off the ground. */
const TROT_PASS_A = {
  nearFore: { hoof: [42, 60] },
  farHind: { hoof: [25, 61] },
  nearHind: { hoof: [20, 59], knee: [0, -1] },
  farFore: { hoof: [38, 59], lifted: true },
}
/** The other diagonal pair (far fore and near hind) reaching forward. */
const TROT_B = {
  farFore: { hoof: [43, 56], lifted: true, knee: [2, -1] },
  nearHind: { hoof: [25, 59] },
  farHind: { hoof: [21, 61] },
  nearFore: { hoof: [38, 61] },
}
const TROT_PASS_B = {
  farFore: { hoof: [39, 60] },
  nearHind: { hoof: [22, 61] },
  farHind: { hoof: [24, 59], knee: [0, -1] },
  nearFore: { hoof: [42, 59], lifted: true },
}

/**
 * Rearing: the front legs pawing up, tucked at the knee (written where they'd be on the standing
 * horse, so they tilt up with it), and the hind legs crouched under, their hooves planted.
 */
const PAWING = {
  nearFore: { hoof: [44, 52], lifted: true, knee: [4, -2] },
  farFore: { hoof: [41, 53], lifted: true, knee: [4, -1] },
}
const CROUCHED = (tuck) => ({
  nearHind: { hoof: [23, 61], knee: [-tuck, 0] },
  farHind: { hoof: [27, 61], knee: [-tuck, 0] },
})
/** The hind hooves: the horse rears round them, so they stay on the ground. */
const REAR_PIVOT = [24, 50]

/**
 * Each frame: `horse` is the horse's pose (see drawHorse in parts/brownHorse.mjs) and `rider` hers:
 * bob (how far she sinks), lean ([x, y] she leans from the saddle), front and back (her hands, on
 * her own 48 x 48 frame), aim (where the front pistol points), reins ('front' or 'back' hand)
 * and fire (true when the front pistol fires).
 */
export const rows = {
  idle: [
    { horse: { breath: 0, tail: 0, nod: 0 }, rider: { bob: 0 } },
    { horse: { breath: 1, tail: -1, nod: 0 }, rider: { bob: 0 } },
    { horse: { breath: 1, tail: -2, nod: 1 }, rider: { bob: 1 } },
    { horse: { breath: 0, tail: -1, nod: 1 }, rider: { bob: 1 } },
  ],
  walk: [
    { horse: { legs: TROT_A, shift: [0, -1], tail: 1 }, rider: { bob: 0 } },
    { horse: { legs: TROT_PASS_A, nod: 1, tail: 0 }, rider: { bob: 1 } },
    { horse: { legs: TROT_B, shift: [0, -1], tail: -1 }, rider: { bob: 0 } },
    { horse: { legs: TROT_PASS_B, nod: 1, tail: 0 }, rider: { bob: 1 } },
  ],
  shoot: [
    {
      horse: { tilt: 13, pivot: REAR_PIVOT, squeeze: 0.04, legs: { ...PAWING, ...CROUCHED(1) }, tail: 1 },
      rider: { bob: 0, lean: [1, 0], front: [34, 27], aim: [1, 0.2], reins: 'back' },
    },
    {
      horse: { tilt: 30, pivot: REAR_PIVOT, squeeze: 0.1, shift: [2, 1], legs: { ...PAWING, ...CROUCHED(2) }, tail: 2 },
      rider: { bob: 0, lean: [2, 0], front: [37, 25], aim: [1, 0], reins: 'back' },
    },
    {
      horse: { tilt: 30, pivot: REAR_PIVOT, squeeze: 0.1, shift: [2, 1], legs: { ...PAWING, ...CROUCHED(2) }, tail: 2 },
      rider: { bob: 0, lean: [2, 0], front: [36, 24], aim: [1, -0.35], reins: 'back', fire: true },
    },
    {
      horse: { tilt: 11, pivot: REAR_PIVOT, squeeze: 0.04, legs: { ...PAWING, ...CROUCHED(1) }, tail: 1 },
      rider: { bob: 1, lean: [1, 0], front: [36, 25], aim: [1, -0.2], reins: 'back' },
    },
  ],
}

const drawHead = heroHeadDrawer('female', SKIN)

/**
 * One frame: the horse first, then her sitting in its saddle, the reins from her hand to the bit,
 * and last her front arm and pistol (in front of everything, nearest to us).
 */
export const draw = (canvas, pose) => {
  const horse = drawHorse(canvas, pose.horse)
  const rider = pose.rider
  const offset = riderOffset(horse.saddle, rider.lean)
  const reinsHand = sunk(rider.reins === 'back' ? LOW_HAND : REINS_HAND, rider.bob)
  drawOver(canvas, offset, (layer) => drawSeatedRider(layer, rider))
  canvas.line(moved(reinsHand, offset), horse.mouth, 1, REINS, { edge: false })
  drawOver(canvas, offset, (layer) => drawFrontArm(layer, rider))
}

/** How far to move her own 48 x 48 drawing so her hips land in the saddle (plus her lean). */
const riderOffset = (saddle, lean = [0, 0]) => {
  return [Math.round(saddle[0] - HIPS[0] + lean[0]), Math.round(saddle[1] - HIPS[1] + lean[1])]
}

/** A point moved by an offset. */
const moved = ([x, y], [dx, dy]) => {
  return [x + dx, y + dy]
}

/**
 * Draws part of her on a canvas of her own (in her usual 48 x 48 hero pixels, with room to spare
 * so a pistol held out isn't cut off), then copies it over the frame, moved by `offset`.
 */
const drawOver = (canvas, [dx, dy], drawPart) => {
  const layer = new Canvas(canvas.width, canvas.height)
  drawPart(layer)
  layer.pixels.forEach((line, y) => line.forEach((color, x) => color && canvas.set(x + dx, y + dy, color)))
}

/**
 * Her, sitting: the back arm and pistol, her body, her front leg over the horse's side, her head
 * and hair. Her back leg is on the far side of the horse, out of sight.
 */
const drawSeatedRider = (canvas, rider) => {
  const pose = { bob: rider.bob }
  const j = joints(pose)
  const backHand = sunk(LOW_HAND, rider.bob)
  drawArm(canvas, j.backShoulder, backHand, true)
  // Her back pistol shows when that hand is free; while shooting it's holding the reins instead.
  if (rider.reins !== 'back') drawPistol(canvas, backHand, LOW_READY, false, true)
  drawBody(canvas, rider.bob)
  drawSeatedLeg(canvas, j.frontHip, rider.bob)
  drawHead(canvas, j.head)
  drawHairOver(canvas, pose)
}

/** Her front arm: on the reins with a pistol pointing low, or (when shooting) held out with the pistol aimed. */
const drawFrontArm = (canvas, rider) => {
  const j = joints({ bob: rider.bob })
  const hand = rider.front ?? sunk(REINS_HAND, rider.bob)
  drawArm(canvas, j.frontShoulder, hand, false)
  drawPistol(canvas, hand, rider.aim ?? LOW_READY, Boolean(rider.fire), false)
}

/** A hand moved down with her as she sinks (bob). */
const sunk = ([x, y], bob) => {
  return [x, y + bob]
}

/**
 * Her front leg astride the horse: the baggy white thigh forward along the saddle, the knee bent,
 * the shin hanging down the horse's side to her shoe in the stirrup.
 */
const drawSeatedLeg = (canvas, hip, bob) => {
  const knee = [hip[0] + 5, hip[1] + 3]
  const foot = [hip[0] + 3, 44 + bob]
  canvas.line(hip, knee, 6.5, PANTS)
  canvas.line(knee, [foot[0], foot[1] - 3], 6, PANTS)
  canvas.rect(foot[0] - 2, foot[1] - 2, foot[0] + 2, foot[1] - 1, darker(PANTS), { edge: false })
  canvas.rect(foot[0] - 2, foot[1], foot[0] + 3, foot[1] + 1, SHOES)
}
