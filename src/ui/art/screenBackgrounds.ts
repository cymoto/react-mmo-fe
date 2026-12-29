/**
 * Which picture goes behind each screen's panel: a simple pixel-art scene
 * (the inn's taproom, the temple's columns), dimmed by the CSS so the text
 * stays easy to read.
 *
 * The scenes are drawn by scripts/draw-screen-backgrounds.mjs into
 * public/art/backgrounds/. A hand-drawn PNG with the same name in
 * public/art/backgrounds/custom/ wins over the drawn one, the same way
 * custom sprite sheets do. Pure: the caller says which custom files exist
 * (see backgroundFiles.ts), so this is easy to test.
 */
import { artId, type ScreenName } from '../tabs/tabLayout'

/** Where a hand-drawn background for this screen would be, like "/art/backgrounds/custom/inn.png". */
export const customBackgroundUrl = (screen: ScreenName): string => {
  return `/art/backgrounds/custom/${artId(screen)}.png`
}

/** The background to show behind this screen: the custom one if it's among `customFiles`, otherwise the drawn scene. */
export const screenBackgroundUrl = (screen: ScreenName, customFiles: ReadonlySet<string>): string => {
  const custom = customBackgroundUrl(screen)
  return customFiles.has(custom) ? custom : `/art/backgrounds/${artId(screen)}.svg`
}
