/**
 * The big dialogue portraits: the picture of whoever is talking, standing beside the text box in a
 * story scene (JRPG style, n: "a portrait can appear left or right with a text box").
 *
 * - Each one is a 96 x 144 PNG in public/art/portraits/<id>.png, made by
 *   scripts/draw-portrait-art.mjs from the hero's battle sprite: the first idle frame's middle
 *   32 x 48, 3 times bigger (Noelani's is public/art/portraits/noelani.png). It's its own file, so
 *   it can be swapped for a real portrait later without touching the sprite.
 * - A hand-drawn one dropped at public/art/portraits/custom/<id>.png wins (see public/art/REPLACE-THE-ART.md).
 * - Each is drawn facing right, which suits the left side of the screen (looking in toward the
 *   middle). On the right side the screen mirrors it, so it looks in toward the middle too.
 *
 * Pure: the caller says which custom files exist (see src/ui/art/portraits.ts).
 */

/** How big a dialogue portrait is, in pixels (the screen shows it bigger, keeping its hard pixel edges). */
export const DIALOGUE_PORTRAIT_SIZE = { width: 96, height: 144 } as const

/** Which side of the screen a speaker's portrait stands on. */
export type PortraitSide = 'left' | 'right'

/** Files in public/ are served from the site's root, so public/art/portraits is /art/portraits. */
const PORTRAITS_URL = '/art/portraits'

/** Where the drawn portrait is, like "/art/portraits/noelani.png". */
export const placeholderPortraitUrl = (id: string): string => {
  return `${PORTRAITS_URL}/${id}.png`
}

/** Where a hand-drawn portrait would be, like "/art/portraits/custom/noelani.png". */
export const customPortraitUrl = (id: string): string => {
  return `${PORTRAITS_URL}/custom/${id}.png`
}

/** The portrait to show: the hand-drawn one if it's among `customFiles` (site paths), else the drawn one. */
export const dialoguePortraitUrl = (id: string, customFiles: ReadonlySet<string>): string => {
  const custom = customPortraitUrl(id)
  return customFiles.has(custom) ? custom : placeholderPortraitUrl(id)
}

/** True when the portrait is flipped left to right: on the right side, so it faces the middle of the screen. */
export const isPortraitMirrored = (side: PortraitSide): boolean => {
  return side === 'right'
}
