/**
 * How heroes can look: their face (one for men, one for women), skin tone, hair
 * style and hair color. Only heroes from the inn get a look; garrison troops,
 * bandits and enemies keep their own pictures.
 *
 * The inn rolls a look once, when it makes a recruit, and it never changes after
 * that (n: male or female at random, skin at random, any style in any color).
 * Each hair style belongs to men or women. To add a style or a color, add it here
 * and draw it in scripts/sprites/hair.mjs, then run `node scripts/draw-sprite-sheets.mjs`.
 *
 * The colors are first guesses, easy to tune.
 */

/** Men and women each have their own face and their own hair styles. */
export const HERO_GENDERS = ['male', 'female'] as const

/** 'male' or 'female'. */
export type HeroGender = (typeof HERO_GENDERS)[number]

/**
 * Skin tones (n: "very pale, tan, and like not super black but like kind of like the dark
 * filipino skin tone"). `color` is the skin, `shade` its darker side.
 */
export const SKIN_TONES = {
  pale: { name: 'Pale', color: '#f6dcc8', shade: '#e2bfa6' },
  tan: { name: 'Tan', color: '#d9a577', shade: '#bf8a5e' },
  brown: { name: 'Brown', color: '#9a6440', shade: '#7f5032' },
} as const

/** A skin tone's id, like 'tan'. */
export type SkinTone = keyof typeof SKIN_TONES

/** Every skin tone id. */
export const SKIN_TONE_IDS = Object.keys(SKIN_TONES) as SkinTone[]

/**
 * Hair styles, each for men or women (n's picks):
 * - men: short anime hair, spiky like Dragon Ball, a tall flat top;
 * - women: a ponytail, a very long braid, a cute bob, medium hair with a middle part,
 *   and long straight hair (like Alice from DDR).
 */
export const HAIR_STYLES = {
  short: { name: 'Short', gender: 'male' },
  spiky: { name: 'Spiky', gender: 'male' },
  flattop: { name: 'Flat top', gender: 'male' },
  ponytail: { name: 'Ponytail', gender: 'female' },
  braid: { name: 'Long braid', gender: 'female' },
  bob: { name: 'Bob', gender: 'female' },
  'middle-part': { name: 'Middle part', gender: 'female' },
  long: { name: 'Long', gender: 'female' },
} as const satisfies Record<string, { name: string; gender: HeroGender }>

/** A hair style's id, like 'ponytail'. */
export type HairStyle = keyof typeof HAIR_STYLES

/** Every hair style id. */
export const HAIR_STYLE_IDS = Object.keys(HAIR_STYLES) as HairStyle[]

/** The hair styles for men or for women, in the order above. */
export const hairStylesFor = (gender: HeroGender): HairStyle[] => {
  return HAIR_STYLE_IDS.filter((style) => HAIR_STYLES[style].gender === gender)
}

/** Hair colors; any style can be any color. `color` is the hair, `shade` its darker side. */
export const HAIR_COLORS = {
  pink: { name: 'Pink', color: '#f28cc0', shade: '#cc5f98' },
  teal: { name: 'Teal', color: '#2dd4bf', shade: '#0f9488' },
  // n asked for blue too (Dec 26).
  blue: { name: 'Blue', color: '#3b82f6', shade: '#1d4ed8' },
  red: { name: 'Red', color: '#d6402f', shade: '#a12a1e' },
  brown: { name: 'Brown', color: '#7a4a2a', shade: '#5b3520' },
  black: { name: 'Black', color: '#2a2630', shade: '#16131b' },
  white: { name: 'White', color: '#eef0f2', shade: '#c3c8ce' },
  blonde: { name: 'Blonde', color: '#f2cf63', shade: '#cfa53c' },
} as const

/** A hair color's id, like 'teal'. */
export type HairColor = keyof typeof HAIR_COLORS

/** Every hair color id. */
export const HAIR_COLOR_IDS = Object.keys(HAIR_COLORS) as HairColor[]

/** The eye color, for the troops' body (body.png). Heroes are drawn with no eyes (n found them weird). */
export const EYE_COLOR = '#1b1f2a'
