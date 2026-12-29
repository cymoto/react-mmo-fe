/**
 * The hand-drawn screen backgrounds that exist, so screenBackgrounds.ts can
 * prefer them over the drawn scenes.
 *
 * import.meta.glob is a Vite feature: at build time it lists the files that
 * match a pattern. Only the names are used, never the pictures, so a PNG
 * dropped into public/art/backgrounds/custom/ shows up after the next build
 * (a reload with `npm run dev`, or a push for the live site).
 */
import { screenBackgroundUrl } from './screenBackgrounds'
import type { ScreenName } from '../tabs/tabLayout'

/** Every custom background as a site path, like "/art/backgrounds/custom/inn.png". */
const CUSTOM_BACKGROUNDS: ReadonlySet<string> = new Set(
  Object.keys(import.meta.glob('../../../public/art/backgrounds/custom/*.png', { query: '?url' })).map((path) => path.replace('../../../public', '')),
)

/** The background to show behind this screen (custom if there is one). */
export const backgroundFor = (screen: ScreenName): string => {
  return screenBackgroundUrl(screen, CUSTOM_BACKGROUNDS)
}
