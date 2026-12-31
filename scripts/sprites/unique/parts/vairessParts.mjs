/**
 * The parts of Vairess's sprite (scripts/sprites/unique/vairess.mjs): where her joints are in a
 * pose, her head, leaf tunic, shorts, legs, arms with their glowing gauntlets, and her sparkles.
 * See parts/vairessPoses.mjs for what each pose field means.
 */
import { bend, tint } from '../../frame.mjs'
import { disc, twinkle } from '../../effects/parts/shapes.mjs'
import { GAUNTLET, GLOW, LEAF_VEIN, SHORTS, SKIN, SPARKLE, SPARKLE_BRIGHT, TUNIC, VINE } from './vairessLook.mjs'

/** Her head is this much smaller than a hero's (radius 9 x 8.5), to suit her fairy size. */
const HEAD_RADIUS = [6.5, 6]

/** A pose's point (a fist or a foot) moved with the whole of her: `shift` forward, `lift` up or down. */
export const placed = (pose, [x, y]) => {
  return [x + pose.shift, y + pose.lift]
}

/** Where her head, shoulders, hips and wing root are in this pose (her upper body leans with `lean`). */
export const vairessJoints = (pose) => {
  const upper = pose.shift + pose.lean
  return {
    head: [25 + upper, 18 + pose.lift],
    frontShoulder: [26 + upper, 25 + pose.lift],
    backShoulder: [23 + upper, 25 + pose.lift],
    frontHip: [25 + pose.shift, 31 + pose.lift],
    backHip: [23 + pose.shift, 31 + pose.lift],
    wingRoot: [22 + pose.shift + pose.lean / 2, 26 + pose.lift],
  }
}

/** The same colours a little darker, for her far arm and leg. */
export const darker = (mat) => {
  return { ...mat, base: tint(mat.base, -0.15), light: tint(mat.light, -0.15), shade: tint(mat.shade, -0.15) }
}

/**
 * Her head: round and a little smaller than a hero's, with the heroes' woman's face (no eyes, like
 * every hero, just a thin brow), placed to fit the smaller head.
 */
export const drawHead = (canvas, [x, y]) => {
  canvas.ellipse(x, y, HEAD_RADIUS[0], HEAD_RADIUS[1], SKIN)
  canvas.dots([[x + 3, y - 1], [x + 4, y - 1]], tint(SKIN.shade, -0.3))
}

/** A pointed fairy ear poking back out of her hair, drawn over it. */
export const drawEar = (canvas, [x, y]) => {
  canvas.polygon([[x - 3, y + 3], [x + 0.5, y + 2.5], [x, y], [x - 5.5, y - 4]], SKIN)
}

/**
 * Her leaf tunic: from her shoulders down past her hips, its hem cut into three leaf points, a
 * light vein down each leaf and a thin vine belt. The top leans with her; the hem stays at her hips.
 */
export const drawTunic = (canvas, pose) => {
  const top = pose.shift + pose.lean
  const hem = pose.shift
  const y = pose.lift
  canvas.polygon([[22 + top, 23 + y], [27.5 + top, 23 + y], [28 + hem, 30 + y], [27 + hem, 33 + y], [25.8 + hem, 31 + y], [24.5 + hem, 33.5 + y], [23.2 + hem, 31 + y], [22 + hem, 33 + y], [21 + hem, 30 + y]], TUNIC)
  canvas.dots([[25 + hem, 31 + y], [25 + hem, 32 + y], [23 + hem, 31 + y], [27 + hem, 31 + y]], LEAF_VEIN)
  canvas.line([21.5 + hem, 29 + y], [28 + hem, 29 + y], 1, VINE, { edge: false })
}

/** Her leaf-green shorts, just showing under the tunic's hem. */
export const drawShorts = (canvas, pose) => {
  canvas.rect(22 + pose.shift, 31 + pose.lift, 27 + pose.shift, 33 + pose.lift, SHORTS)
}

/** A bare leg from the hip, dangling down to a pointed green slipper. */
export const drawLeg = (canvas, hip, foot, isBack) => {
  const skin = isBack ? darker(SKIN) : SKIN
  const knee = bend(hip, foot, [0.8, 0])
  canvas.line(hip, knee, 3, isBack ? darker(SHORTS) : SHORTS)
  canvas.line(knee, foot, 2.5, skin)
  // The slipper: a little leaf pointing down and forward, the toe pointed like a dancer's.
  canvas.polygon([[foot[0] - 1.5, foot[1] - 1], [foot[0] + 1.5, foot[1] - 1.5], [foot[0] + 2.5, foot[1] + 1.5]], isBack ? darker(TUNIC) : TUNIC)
}

/**
 * A bare arm (her tunic is sleeveless) from the shoulder to the fist, with a glowing gauntlet from
 * the elbow down. `glow` makes the fist shine bright (her Fae talents and the landed punch).
 */
export const drawArm = (canvas, shoulder, fist, { isBack = false, glow = false } = {}) => {
  const skin = isBack ? darker(SKIN) : SKIN
  const metal = isBack ? darker(GAUNTLET) : GAUNTLET
  const elbow = bend(shoulder, fist, [-0.5, 0.8])
  const cuff = partway(elbow, fist, 0.4)
  canvas.line(shoulder, elbow, 2.5, skin)
  canvas.line(elbow, cuff, 2.5, skin)
  canvas.line(cuff, fist, 3, metal)
  canvas.ellipse(fist[0], fist[1], 2, 2, metal)
  // The glow: a white-hot pixel in the fist always, the whole fist when it shines.
  const [fx, fy] = fist.map(Math.round)
  canvas.dots(glow ? [[fx, fy], [fx - 1, fy], [fx, fy - 1], [fx - 1, fy - 1]] : [[fx, fy - 1]], GLOW)
}

/** The point `share` of the way from a to b (0 = a, 1 = b). */
const partway = ([ax, ay], [bx, by], share) => {
  return [ax + (bx - ax) * share, ay + (by - ay) * share]
}

/**
 * The punch's streak: pink lines of fairy light trailing `length` pixels behind her, at her
 * head, middle and legs, broken by white sparkles, fading out (shorter lines) toward the end.
 */
export const drawTrail = (canvas, pose) => {
  if (!pose.trail) return
  const j = vairessJoints(pose)
  const back = j.wingRoot[0] - 4
  const streaks = [[j.head[1] + 1, pose.trail], [j.frontShoulder[1] + 3, pose.trail - 3], [j.frontHip[1] + 3, pose.trail - 6]]
  for (const [y, length] of streaks) {
    if (length <= 0) continue
    canvas.line([back - length, y], [back, y], 1, { base: SPARKLE, light: SPARKLE, shade: SPARKLE, edge: SPARKLE }, { edge: false })
    canvas.dots([[Math.round(back - length / 2), y]], SPARKLE_BRIGHT)
  }
}

/** The burst of light where her fist lands: a pink flash with a white-hot middle, and sparks flying off it. */
export const drawImpact = (canvas, fist) => {
  const [x, y] = fist.map(Math.round)
  disc(canvas, x + 4, y, 3.5, SPARKLE)
  disc(canvas, x + 4, y, 2, SPARKLE_BRIGHT)
  canvas.dots([[x + 4, y - 5], [x + 7, y - 3], [x + 8, y], [x + 7, y + 3], [x + 4, y + 5]], SPARKLE_BRIGHT)
}

/** The talent glow: a few twinkles of fae light above her raised hands. */
export const drawTalentSparkles = (canvas, fist) => {
  const [x, y] = fist.map(Math.round)
  twinkle(canvas, x + 2, y - 4, 1, SPARKLE, SPARKLE_BRIGHT)
  canvas.dots([[x + 5, y - 1], [x - 2, y - 6]], SPARKLE_BRIGHT)
}
