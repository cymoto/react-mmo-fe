/**
 * Noelani's colours, shared by her sprite sheet (scripts/sprites/unique/noelani.mjs) and her big
 * dialogue portrait (scripts/portraits/noelani.mjs), so both always match.
 * n's look for her: an anime girl with long blue hair, a sleeveless red crop top, baggy white
 * pants, dual wielding pistols. The exact shades, her skin tone and her eye colour are guesses.
 */
import { material } from '../../frame.mjs'
import { HAIR_COLORS, SKIN_TONES } from '../../heroLooks.mjs'

/** Her skin: the heroes' pale tone (a guess), with its own darker side. */
export const SKIN = { ...material(SKIN_TONES.pale.color), shade: SKIN_TONES.pale.shade }
/** Her hair: the heroes' blue, so she reads as "blue hair" next to them. */
export const HAIR_ID = 'blue'
export const HAIR = { ...material(HAIR_COLORS.blue.color), shade: HAIR_COLORS.blue.shade }
/** The sleeveless red crop top. */
export const TOP = material('#d8323a')
/** The baggy white pants: off-white, with a cool grey shade so the folds show. */
export const PANTS = { ...material('#eef0f4'), light: '#ffffff', shade: '#c3c9d6', edge: '#8b93a6' }
/** A dark leather belt with a gold buckle, and dark shoes. */
export const BELT = material('#4a3226')
export const GOLD = material('#e2b848')
export const SHOES = material('#2b2633')
/** The twin pistols: steel barrels, dark wooden grips, gold trim. */
export const STEEL = material('#c4cad8')
export const DARK_STEEL = material('#5a6172')
export const GRIP = material('#6b3f26')
/** Her eyes in the big portrait (the small battle sprite has no eyes, like every hero's). A guess: amber, against the blue hair. */
export const EYES = '#e0912f'
