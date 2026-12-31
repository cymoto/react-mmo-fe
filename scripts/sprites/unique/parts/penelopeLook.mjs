/**
 * Penelope's colours and club sizes, for her two sheets (scripts/sprites/unique/penelope.mjs, her
 * standing sheet, and penelope-battle.mjs, her battle sheet). Her dialogue portrait is made from her
 * standing sheet (scripts/portraits/penelope.mjs), so it always matches.
 *
 * n's look for her: a girl with spiky red hair in a maid outfit (a black and white maid dress with
 * an apron and a headband), carrying a HUGE spiked club about twice her height on her shoulder.
 * The exact shades and her pale skin are guesses.
 */
import { material } from '../../frame.mjs'
import { HAIR_COLORS, SKIN_TONES } from '../../heroLooks.mjs'

/** Her skin: the heroes' pale tone (a guess), with its own darker side. */
export const SKIN = { ...material(SKIN_TONES.pale.color), shade: SKIN_TONES.pale.shade }
/** Her hair: the heroes' red, so she reads as "red hair" next to them. */
export const HAIR = { ...material(HAIR_COLORS.red.color), shade: HAIR_COLORS.red.shade }
/** The maid dress: a dark charcoal, a little lighter than the outline so it doesn't melt into it. */
export const DRESS = { ...material('#3a3646'), light: '#5d5870', shade: '#2a2733', edge: '#211e29' }
/** The white apron, collar, cuffs, frills and headband: off-white with a cool grey shade. */
export const WHITE = { base: '#f2f3f7', light: '#ffffff', shade: '#cdd2dc', edge: '#9aa1b2' }
/** Her stockings: white like the apron, a touch greyer so the legs read apart from it. */
export const STOCKINGS = { base: '#e4e6ee', light: '#f6f7fb', shade: '#c3c8d4', edge: '#8e95a6' }
/** Black shoes (maid's Mary Janes). */
export const SHOES = material('#26222e')

/** The club: dark oak, a leather-wrapped handle, steel spikes and dark iron bands. */
// Its light side is only a little lighter than the usual, so the long head stays brown when it lies flat.
export const WOOD = { ...material('#7a4a2a'), light: '#94603a' }
export const GRIP_WRAP = material('#4a2e1c')
export const SPIKE = { ...material('#c9cfdb'), edge: '#6a7182' }
export const IRON = material('#4d5363')

/**
 * How big the club is, on each sheet (all in pixels along the club, from the end of its handle):
 * - length: the whole club, handle end to the tip of the head,
 * - grip: how far up the handle her hand holds it,
 * - handle: how long the thin handle is before the head starts to swell,
 * - handleWidth, startWidth, endWidth: how thick the handle is, and the head where it starts and at its end,
 * - spike: how far each spike sticks out, and spacing: how far apart they are along the head.
 *
 * In battle (her battle sheet, frames 176 pixels across) it's about twice her height (n): she's
 * about 43 pixels tall, the club 80. A hero frame (48 pixels, her standing sheet) can't hold that,
 * so outside battle it's as big as fits on her shoulder, about her own height.
 */
export const BATTLE_CLUB = { length: 80, grip: 7, handle: 32, handleWidth: 4, startWidth: 7, endWidth: 16, spike: 3.8, spacing: 6 }
export const STANDING_CLUB = { length: 40, grip: 4, handle: 16, handleWidth: 2.6, startWidth: 4, endWidth: 7.5, spike: 1.6, spacing: 4 }
