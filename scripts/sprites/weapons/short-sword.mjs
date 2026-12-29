/**
 * A short sword, drawn in the front hand in every hero pose: a grip, a gold
 * guard and a steel blade pointing the way the pose aims.
 *
 * Tiers: one cutting edge and the point take the tier's colour, and on gem
 * tiers a small gem sits in the middle of the guard.
 *
 * Each weapon file exports `id` (the weapon's gear id), `attackRow` (the hero
 * row it attacks with: swing, shoot-bow, shoot-gun or cast) and `draw(canvas, pose, row, options)`,
 * where `options.tier` is the gear tier to draw (see scripts/sprites/tierParts.mjs).
 * scripts/draw-sprite-sheets.mjs finds every file in this folder by itself.
 */
import { material, unit } from '../frame.mjs'
import { edgeLine, edgeMaterial, setGems, tierOf } from '../tierParts.mjs'

export const id = 'short-sword'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'swing'

export const draw = (canvas, pose, row, options) => {
  const tier = tierOf(options)
  const hand = pose.front
  const [dx, dy] = unit(pose.aim)
  const grip = [hand[0] - dx * 3, hand[1] - dy * 3]
  const guard = [hand[0] + dx * 2, hand[1] + dy * 2]
  const tip = [hand[0] + dx * 14, hand[1] + dy * 14]
  canvas.line(grip, guard, 2.5, material('#6b4a2a'))
  canvas.line(guard, tip, 3, material('#d8dee8'))
  drawTieredEdge(canvas, guard, tip, [dx, dy], tier)
  // The guard crosses the blade at a right angle.
  canvas.line([guard[0] - dy * 3, guard[1] + dx * 3], [guard[0] + dy * 3, guard[1] - dx * 3], 2, material('#d4a72c'))
  setGems(canvas, [guard], tier)
}

/** The blade's cutting edge (one side, from just past the guard) and its last three pixels in the tier's colour. */
const drawTieredEdge = (canvas, guard, tip, [dx, dy], tier) => {
  const edge = edgeMaterial(tier)
  edgeLine(canvas, [guard[0] + dx * 2 + dy * 0.8, guard[1] + dy * 2 - dx * 0.8], [tip[0] - dx * 2 + dy * 0.8, tip[1] - dy * 2 - dx * 0.8], edge.base)
  canvas.line([tip[0] - dx * 3, tip[1] - dy * 3], tip, 3, edge, { edge: false })
}
