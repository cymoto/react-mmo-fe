/**
 * Vairess's own sprite sheet (unique/vairess.png), used everywhere: on the battle board, in fight
 * cards and outside battle (she has no separate battle sheet). A unique hero (src/config/uniqueHeroes.ts)
 * is drawn whole on one sheet, with no layers stacked on top, because her outfit and gauntlets are
 * her own and never change. It's the same size and rows as a hero sheet (192 x 288: idle, walk,
 * swing, shoot-bow, shoot-gun, cast) and faces right like the heroes.
 *
 * Her look (n): a small fairy, about 70% of a hero's height, hovering a little off the ground, with
 * long pink hair, see-through teal butterfly wings, a green leaf tunic and shorts, and glowing gauntlets.
 * - idle: she hovers, bobbing up and down while her wings flutter.
 * - walk: she flies along (she never walks), leaning in, wings beating fast.
 * - swing: her punch (n: "she flies forward quickly and punches"): she draws back, streaks forward
 *   with a pink sparkle trail, jabs with a burst of light, then drifts back. Both shooting rows are
 *   the punch too, since she holds no bow or gun, so whichever attack row a fight card plays is it.
 * - cast: her Fae talents: hands raised and shining, wings wide.
 * Her poses are her own (parts/vairessPoses.mjs), since she's smaller than the heroes and never stands.
 *
 * Her parts are in parts/: vairessLook.mjs (colours), vairessPoses.mjs, vairessParts.mjs (body),
 * vairessWings.mjs and vairessHair.mjs.
 *
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself: export `id`, `draw`,
 * and `poses` for any row whose poses aren't the heroes' own (here, every row).
 */
import { drawArm, drawEar, drawHead, drawImpact, drawLeg, drawShorts, drawTalentSparkles, drawTrail, drawTunic, placed, vairessJoints } from './parts/vairessParts.mjs'
import { drawBackHair, drawHairOver } from './parts/vairessHair.mjs'
import { drawWings } from './parts/vairessWings.mjs'
import { HAIR } from './parts/vairessLook.mjs'
import { VAIRESS_POSES } from './parts/vairessPoses.mjs'

export const id = 'vairess'

/** Every row's poses are her own (see parts/vairessPoses.mjs). */
export const poses = VAIRESS_POSES

/**
 * One frame of her, back to front: the sparkle trail, her wings, her back hair, far leg and arm,
 * shorts and tunic, near leg, head, the hair over it and her pointed ear, then her near arm (before
 * the head when it's cocked back behind it), and any burst of light on top.
 */
export const draw = (canvas, pose) => {
  const j = vairessJoints(pose)
  const front = placed(pose, pose.front)
  drawTrail(canvas, pose)
  drawWings(canvas, j.wingRoot, pose.wings)
  drawBackHair(canvas, j.head, pose, HAIR)
  drawLeg(canvas, j.backHip, placed(pose, pose.feet[1]), true)
  drawArm(canvas, j.backShoulder, placed(pose, pose.back), { isBack: true, glow: pose.glow })
  drawShorts(canvas, pose)
  drawTunic(canvas, pose)
  drawLeg(canvas, j.frontHip, placed(pose, pose.feet[0]), false)
  if (pose.raised) drawArm(canvas, j.frontShoulder, front, { glow: pose.glow || pose.flash })
  drawHead(canvas, j.head)
  drawHairOver(canvas, j.head, HAIR)
  drawEar(canvas, j.head)
  if (!pose.raised) drawArm(canvas, j.frontShoulder, front, { glow: pose.glow || pose.flash })
  if (pose.flash) drawImpact(canvas, front)
  if (pose.glow) drawTalentSparkles(canvas, front)
}
