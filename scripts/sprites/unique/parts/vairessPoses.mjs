/**
 * Vairess's poses, one list of 4 frames per row of her sheet (the hero rows: idle, walk, swing,
 * shoot-bow, shoot-gun, cast). She's a small fairy, about 70% of a hero's height (n), so her
 * poses are her own, not the heroes' (scripts/sprites/frame.mjs).
 *
 * Every point is in the 48 x 48 frame (x from the left, y from the top), written as if she
 * floated at her usual height and place; `lift` and `shift` then move all of her together (so a
 * fist written at x 35 with shift 4 is drawn at x 39):
 * - lift: how far up (negative) or down she floats this frame: her hovering bob.
 * - shift: how far forward (right) all of her is this frame: the punch's streak forward.
 * - lean: how far forward her head and shoulders lean past her hips.
 * - front / back: where her near and far fists are (both wear the glowing gauntlets).
 * - feet: [near foot, far foot]. She never stands: her legs dangle, toes pointed.
 * - wings: how far her wings are open, 1 = spread wide back, 0 = flapped shut upright.
 * - trail: how long the pink sparkle streak behind her is (the punch), in pixels; 0 for none.
 * - flash: true on the frame her fist lands (a burst of light at the gauntlet).
 * - glow: true when her hands shine with fae magic (her Fae talents, the cast row).
 * - raised: true when her near fist is cocked back behind her head, so it's drawn before the head.
 */

/** Her legs, dangling a little behind her as she hovers. */
const DANGLE = [[25, 39], [22, 38]]
/** Her legs trailing out behind her as she flies forward. */
const TRAILING = [[22, 38], [19, 37]]
/** Her legs streaming straight back in the punch's rush. */
const STREAMING = [[19, 36], [16, 35]]

/** One frame of hovering in place: fists loose at her sides, wings at `wings`, floating at `lift`. */
const hovering = (lift, wings) => {
  return { lift, shift: 0, lean: 0, front: [28, 30], back: [22, 30], feet: DANGLE, wings }
}

/** Idle: she bobs up and down as her wings flutter (open, half, shut, half). */
const IDLE = [hovering(0, 1), hovering(-1, 0.55), hovering(-2, 0.15), hovering(-1, 0.55)]

/** One frame of flying along: leaning in, legs trailing, wings beating fast. */
const flying = (lift, wings) => {
  return { lift, shift: 0, lean: 1, front: [29, 29], back: [22, 29], feet: TRAILING, wings }
}

/** Walk (on the board she flies, never walks): two quick wing beats a loop. */
const FLY = [flying(0, 1), flying(-1, 0.2), flying(0, 1), flying(-1, 0.2)]

/**
 * Her punch (n: "she flies forward quickly and punches"): she draws her fist back, streaks forward
 * with a sparkle trail, jabs with a burst of light, then drifts back to a hover.
 */
const PUNCH = [
  { lift: -1, shift: -1, lean: -1, front: [24, 27], back: [28, 28], feet: DANGLE, wings: 1 },
  { lift: -1, shift: 3, lean: 2, front: [30, 27], back: [22, 29], feet: STREAMING, wings: 0.15, trail: 14 },
  { lift: -1, shift: 4, lean: 2, front: [35, 26], back: [21, 29], feet: STREAMING, wings: 0.35, trail: 7, flash: true },
  { lift: 0, shift: 2, lean: 1, front: [29, 29], back: [21, 30], feet: TRAILING, wings: 0.8, trail: 2 },
]

/** Her Fae talents (the cast row): hands together, then held up and out, shining, wings wide. */
const TALENT = [
  { lift: 0, shift: 0, lean: 0, front: [27, 28], back: [26, 29], feet: DANGLE, wings: 1 },
  { lift: -1, shift: 0, lean: 0, front: [31, 22], back: [29, 23], feet: DANGLE, wings: 0.6, glow: true },
  { lift: -2, shift: 0, lean: 0, front: [32, 21], back: [30, 22], feet: DANGLE, wings: 1, glow: true },
  { lift: -1, shift: 0, lean: 0, front: [31, 23], back: [29, 24], feet: DANGLE, wings: 0.6, glow: true },
]

/**
 * Every row of her sheet. She holds no bow or gun, so both shooting rows are her punch too: a
 * fight card plays whichever attack row the game picks for her, and it's always her punch.
 */
export const VAIRESS_POSES = {
  idle: IDLE,
  walk: FLY,
  swing: PUNCH,
  'shoot-bow': PUNCH,
  'shoot-gun': PUNCH,
  cast: TALENT,
}
