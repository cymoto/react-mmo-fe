import { describe, expect, it } from 'vitest'
import * as config from '../../../src/config/heroLooks.ts'
import * as mirror from '../heroLooks.mjs'

/** Only the fields the scripts use, from each entry of a config table. */
const pick = (table, fields) => Object.fromEntries(Object.entries(table).map(([id, entry]) => [id, Object.fromEntries(fields.map((f) => [f, entry[f]]))]))

// scripts/sprites/heroLooks.mjs is a copy of src/config/heroLooks.ts for the drawing scripts.
// If this fails, copy the changed values across and run node scripts/draw-sprite-sheets.mjs.
describe('the scripts’ copy of the hero looks', () => {
  // Each table has the same entries in the same order, with the fields the scripts use.
  it.each([
    ['SKIN_TONES', ['color', 'shade']],
    ['HAIR_STYLES', ['gender']],
    ['HAIR_COLORS', ['color', 'shade']],
  ])('has the same %s', (table, fields) => {
    expect(mirror[table]).toEqual(pick(config[table], fields))
    expect(Object.keys(mirror[table])).toEqual(Object.keys(config[table]))
  })

  it('has the same genders and eye color', () => {
    expect(mirror.HERO_GENDERS).toEqual([...config.HERO_GENDERS])
    expect(mirror.EYE_COLOR).toBe(config.EYE_COLOR)
  })
})
