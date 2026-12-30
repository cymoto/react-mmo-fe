/**
 * The dialogue portraits the game should show, with hand-drawn ones winning over the drawn ones.
 * The rules are in src/sprites/dialoguePortraits.ts; this file only finds out which custom
 * portraits exist (public/art/portraits/custom/<id>.png).
 *
 * import.meta.glob is a Vite feature: at build time it lists the files that match a pattern.
 * We only want the names (the keys), so a PNG dropped into public/art/portraits/custom/ shows up
 * after the next rebuild (`npm run dev` picks it up on reload).
 */
import { dialoguePortraitUrl as pickPortrait } from '../../sprites/dialoguePortraits'

/** Every custom portrait as a site path, like "/art/portraits/custom/noelani.png". */
const CUSTOM_PORTRAITS: ReadonlySet<string> = new Set(
  Object.keys(import.meta.glob('../../../public/art/portraits/custom/*.png', { query: '?url' })).map((path) => path.replace('../../../public', '')),
)

/** The portrait picture for a speaker, like "noelani": the hand-drawn one if there is one, else the drawn one. */
export const dialoguePortraitUrl = (id: string): string => {
  return pickPortrait(id, CUSTOM_PORTRAITS)
}
