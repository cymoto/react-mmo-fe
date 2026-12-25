import { describe, expect, it } from 'vitest'
import * as config from '../../../src/config/heroLooks.ts'
import * as mirror from '../heroLooks.mjs'

/** Only the fields the scripts use, from each entry of a config table. */
const pick = (table, fields) => Object.fromEntries(Object.entries(table).map(([id, entry]) => [id, Object.fromEntries(fields.map((f) => [f, entry[f]]))]))

// scripts/sprites/heroLooks.mjs is a copy of src/config/heroLooks.ts for the drawing scripts.
// If this fails, copy the changed values across and run node scripts/draw-sprite-sheets.mjs.
describe('the scripts’ copy of the hero looks', () => {
  it('has the same genders', () => {
    expect(mirror.HERO_GENDERS).toEqual([...config.HERO_GENDERS])
  })

  it('has the same skin tones, in the same order, with the same colors', () => {
    expect(mirror.SKIN_TONES).toEqual(pick(config.SKIN_TONES, ['color', 'shade']))
    expect(Object.keys(mirror.SKIN_TONES)).toEqual(Object.keys(config.SKIN_TONES))
  })

  it('has the same hair styles, each for the same gender', () => {
    expect(mirror.HAIR_STYLES).toEqual(pick(config.HAIR_STYLES, ['gender']))
    expect(Object.keys(mirror.HAIR_STYLES)).toEqual(Object.keys(config.HAIR_STYLES))
  })

  it('has the same hair colors', () => {
    expect(mirror.HAIR_COLORS).toEqual(pick(config.HAIR_COLORS, ['color', 'shade']))
    expect(Object.keys(mirror.HAIR_COLORS)).toEqual(Object.keys(config.HAIR_COLORS))
  })

  it('has the same eye color', () => {
    expect(mirror.EYE_COLOR).toBe(config.EYE_COLOR)
  })
})
