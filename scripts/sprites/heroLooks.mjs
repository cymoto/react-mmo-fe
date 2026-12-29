/**
 * The hero look values the sprite scripts need: skin tones, hair styles and hair colors.
 *
 * These are a copy of src/config/heroLooks.ts (the scripts are plain Node .mjs and
 * can't import a TypeScript file). scripts/sprites/tests/heroLooks.test.mjs checks
 * that both say the same thing, so if you change one, change the other too, then run
 * `node scripts/draw-sprite-sheets.mjs` to redraw the body and hair sheets.
 */

/** Men and women each have their own face and their own hair styles. */
export const HERO_GENDERS = ['male', 'female']

/** Skin tones: `color` is the skin, `shade` its darker side. */
export const SKIN_TONES = {
  pale: { color: '#f6dcc8', shade: '#e2bfa6' },
  tan: { color: '#d9a577', shade: '#bf8a5e' },
  brown: { color: '#9a6440', shade: '#7f5032' },
}

/** Hair styles, each for men or women. Each is drawn by the matching file in scripts/sprites/hair/. */
export const HAIR_STYLES = {
  short: { gender: 'male' },
  spiky: { gender: 'male' },
  flattop: { gender: 'male' },
  ponytail: { gender: 'female' },
  braid: { gender: 'female' },
  bob: { gender: 'female' },
  'middle-part': { gender: 'female' },
  long: { gender: 'female' },
}

/** Hair colors: `color` is the hair, `shade` its darker side. Any style can be any color. */
export const HAIR_COLORS = {
  pink: { color: '#f28cc0', shade: '#cc5f98' },
  teal: { color: '#2dd4bf', shade: '#0f9488' },
  blue: { color: '#3b82f6', shade: '#1d4ed8' },
  red: { color: '#d6402f', shade: '#a12a1e' },
  brown: { color: '#7a4a2a', shade: '#5b3520' },
  black: { color: '#2a2630', shade: '#16131b' },
  white: { color: '#eef0f2', shade: '#c3c8ce' },
  blonde: { color: '#f2cf63', shade: '#cfa53c' },
}

/** The eye color, for the troops' body (body.png). Heroes are drawn with no eyes (n found them weird). */
export const EYE_COLOR = '#1b1f2a'

/** A hero body sheet's id, like "female-tan" (the same as heroBodySheetId in src/sprites/heroLookSheets.ts). */
export const heroBodyId = (gender, skin) => {
  return `${gender}-${skin}`
}

/** A hair sheet's id, like "bob-teal" (the same as hairSheetId in src/sprites/heroLookSheets.ts). */
export const hairId = (style, color) => {
  return `${style}-${color}`
}
