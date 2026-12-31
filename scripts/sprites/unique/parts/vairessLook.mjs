/**
 * Vairess's colours, for her sprite sheet (scripts/sprites/unique/vairess.mjs). Her dialogue
 * portrait is made from that sheet (scripts/portraits/vairess.mjs), so it always matches.
 * n's look for her: a small fairy with long pink hair, see-through teal butterfly wings, a green
 * leaf tunic and shorts, and glowing gauntlets. The exact shades and her skin tone are guesses.
 *
 * A colour written '#rrggbbaa' is see-through: the last two digits say how solid it is (00 to ff),
 * which is how her wings let the battle board show through them (scripts/png.mjs writes them).
 */
import { material } from '../../frame.mjs'
import { SKIN_TONES } from '../../heroLooks.mjs'
import { hairMaterial } from '../../hair.mjs'

/** Her skin: the heroes' pale tone (a guess), with its own darker side. */
export const SKIN = { ...material(SKIN_TONES.pale.color), shade: SKIN_TONES.pale.shade }
/** Her hair: the heroes' pink (src/config/heroLooks.ts), so she reads as "pink hair" next to them. */
export const HAIR = hairMaterial('pink')
/** The leaf tunic: a fresh leaf green, with a lighter vein down the middle of each leaf. */
export const TUNIC = material('#3fae4f')
export const LEAF_VEIN = '#9be08a'
/** The shorts: a darker green, like the underside of a leaf. */
export const SHORTS = material('#2a6e38')
/** A thin vine belt. */
export const VINE = material('#6b4a2b')
/** The glowing gauntlets: pale gold, with a white-hot glow in the middle of the fist. */
export const GAUNTLET = { ...material('#f7d65a'), light: '#fff4b8', edge: '#b8901f' }
export const GLOW = '#fffbea'
/**
 * The butterfly wings: a see-through teal (about half solid), a lighter spot near the tip, and a
 * solid darker teal for the rim and the veins so the shape still reads on any background.
 */
export const WING = { base: '#5eead48c', light: '#99f6e48c', shade: '#2dd4bf8c', edge: '#0f9488' }
/** The wing behind her: the same, a little darker, so the two wings read as two. */
export const FAR_WING = { base: '#2dd4bf8c', light: '#5eead48c', shade: '#14b8a68c', edge: '#0b6f66' }
export const WING_VEIN = '#0f9488'
export const WING_SPOT = '#ccfbf1c0'
/** Her sparkles (the punch's streak and the talent glow): pink and white fairy light. */
export const SPARKLE = '#f9a8d4'
export const SPARKLE_BRIGHT = '#ffffff'
