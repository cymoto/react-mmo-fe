/**
 * The rules scripts/check-custom-sprites.mjs uses to check a hand-drawn screen
 * background in public/art/backgrounds/custom/ (see public/art/backgrounds/README.md).
 * Pure: it gets the screen names and the file's bytes, and never touches the disk.
 *
 * A background is a PNG named after its screen ("inn.png", "magic-academy.png"),
 * any size as long as it's 16:9, since the game stretches it to the panel's width.
 */
import { pngSize } from './checkSheet.mjs'

/** A background's shape: 16 wide for every 9 tall. */
const WIDE = 16
const TALL = 9

/** True when a width and height are 16:9 (96 x 54, 384 x 216...). */
const isSixteenByNine = ({ width, height }) => {
  return width * TALL === height * WIDE
}

/** Why the name is wrong, listing the names that would work. */
const unknownScreenProblem = (screens) => {
  return `is not the name of a screen. Known backgrounds: ${screens.map((screen) => `${screen}.png`).join(', ')}`
}

/**
 * Checks one custom background, like "inn.png". `screens` are the screens that have a
 * background ("home", "inn", ...). `problems` is empty when it's fine.
 */
export const checkBackground = (screens, file, bytes) => {
  const size = pngSize(bytes)
  const problems = [
    screens.includes(file.replace(/\.png$/, '')) ? null : unknownScreenProblem(screens),
    size ? null : 'is not a PNG file',
    size && !isSixteenByNine(size) ? `is ${size.width} x ${size.height} pixels, but should be 16:9 wide (like 96 x 54 or 384 x 216)` : null,
  ]
  return { file, problems: problems.filter((problem) => problem !== null) }
}
