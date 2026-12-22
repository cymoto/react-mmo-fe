/**
 * A hunting bow: held upright in the front hand with its string pulled to the
 * back hand in the shoot-bow row, and carried down everywhere else.
 */
import { material, stringLine } from '../frame.mjs'

export const id = 'hunting-bow'

/** Which hero row this weapon attacks with (swing, shoot-bow, shoot-gun or cast). */
export const attackRow = 'shoot-bow'

export function draw(canvas, pose, row) {
  const wood = material('#8a5a2b')
  const [hx, hy] = pose.front
  if (row !== 'shoot-bow') {
    canvas.line([hx - 1, hy - 6], [hx + 2, hy + 8], 2.5, wood)
    return
  }
  const top = [hx + 1, hy - 11]
  const bottom = [hx + 1, hy + 11]
  canvas.line(top, [hx + 3, hy], 2.5, wood)
  canvas.line([hx + 3, hy], bottom, 2.5, wood)
  // The string goes from each tip to the back hand, which pulls it.
  for (const tip of [top, bottom]) stringLine(canvas, tip, pose.back)
  // An arrow sits on the string until it's let go (the last frame, when the back hand flicks back past x 21).
  if (pose.back[0] > 21) canvas.line(pose.back, [hx + 7, hy], 1.5, material('#c8a46a'), { edge: false })
}
