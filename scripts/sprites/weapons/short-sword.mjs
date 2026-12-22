/**
 * A short sword, drawn in the front hand in every hero pose: a grip, a gold
 * guard and a steel blade pointing the way the pose aims.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row)`.
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { material, unit } from '../frame.mjs'

export const id = 'short-sword'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

export function draw(canvas, pose) {
  const hand = pose.front
  const [dx, dy] = unit(pose.aim)
  const grip = [hand[0] - dx * 3, hand[1] - dy * 3]
  const guard = [hand[0] + dx * 2, hand[1] + dy * 2]
  const tip = [hand[0] + dx * 14, hand[1] + dy * 14]
  canvas.line(grip, guard, 2.5, material('#6b4a2a'))
  canvas.line(guard, tip, 3, material('#d8dee8'))
  // The guard crosses the blade at a right angle.
  canvas.line([guard[0] - dy * 3, guard[1] + dx * 3], [guard[0] + dy * 3, guard[1] - dx * 3], 2, material('#d4a72c'))
}
